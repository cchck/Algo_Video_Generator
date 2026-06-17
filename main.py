"""
AlgoVideo Pipeline — Step-by-step algorithm video generation
=============================================================

Commands (run in order, or skip to any step with cached data):

  python main.py fetch 172              # Step 1: Fetch problem → problem.json
  python main.py script                 # Step 2: Generate script → script.md
  python main.py slides                 # Step 3: Design slides → slides.json
  python main.py tts                    # Step 4: Clean text + synthesize audio
  python main.py render                 # Step 5: Render video with Remotion
  python main.py subtitle              # Step 6: Generate & burn subtitles
  python main.py all 172               # Run everything end-to-end

  python main.py regen-slide 3         # Regenerate a single slide's design
  python main.py regen-audio 3         # Re-synthesize audio for one slide
  python main.py preview               # Open Remotion Studio for previewing

Each step reads from and writes to output/draft/. You can edit any
intermediate file (script.md, slides.json, etc.) between steps.
"""

import os
import sys
import json
import time
import shutil
import subprocess

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import config


# ─── Helpers ────────────────────────────────────────────────────

def ensure_dirs():
    for d in [config.OUTPUT_DIR, config.DRAFT_DIR, config.AUDIO_DIR, config.VIDEO_DIR]:
        os.makedirs(d, exist_ok=True)


def save_json(data, filename):
    path = os.path.join(config.DRAFT_DIR, filename)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print(f"  Saved: {path}")
    return path


def load_json(filename):
    path = os.path.join(config.DRAFT_DIR, filename)
    if not os.path.exists(path):
        print(f"  Error: {path} not found. Run the previous step first.")
        sys.exit(1)
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def save_text(text, filename):
    path = os.path.join(config.DRAFT_DIR, filename)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print(f"  Saved: {path}")
    return path


def load_text(filename):
    path = os.path.join(config.DRAFT_DIR, filename)
    if not os.path.exists(path):
        print(f"  Error: {path} not found. Run the previous step first.")
        sys.exit(1)
    with open(path, "r", encoding="utf-8") as f:
        return f.read()


def get_audio_duration(path: str) -> float:
    cmd = [
        "ffprobe", "-v", "quiet",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        path,
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    try:
        return float(result.stdout.strip())
    except (ValueError, AttributeError):
        print(f"  Warning: could not read duration of {path}, defaulting to 5s")
        return 5.0


# ─── Step 1: Fetch ──────────────────────────────────────────────

def cmd_fetch(problem_input: str):
    """Fetch a LeetCode problem and save to draft/problem.json."""
    from algo.tools.problem_fetcher import fetch_problem, fetch_problem_by_id

    print(f"\n[Step 1] Fetching problem: {problem_input}")
    if problem_input.isdigit():
        problem = fetch_problem_by_id(int(problem_input))
    else:
        problem = fetch_problem(problem_input)

    # Switch the current job to this problem so all per-job dirs resolve
    # to output/algo/<id>/{draft,audio,video}/.
    slug = f"{int(problem['id']):04d}"
    config.set_current_job("algo", slug)
    ensure_dirs()

    save_json(problem, "problem.json")
    print(f"  #{problem['id']} {problem['title']} ({problem['difficulty']})")
    print(f"  Tags: {', '.join(problem['tags'])}")
    print(f"  Job:  algo/{slug}")
    print(f"\n  Next: python main.py script")


# ─── Step 2: Script ─────────────────────────────────────────────

def cmd_script():
    """Generate spoken script from problem.json → script.md + sentences.json."""
    from algo.agents.script_writer import generate_script, split_sentences

    ensure_dirs()
    problem = load_json("problem.json")
    print(f"\n[Step 2] Generating script for #{problem['id']} {problem['title']}...")
    script = generate_script(problem)
    save_text(script["full_text"], "script.md")

    sentences = split_sentences(script["body"])
    save_json(sentences, "sentences.json")

    print(f"  Title:     {script['title']}")
    print(f"  Length:    {len(script['body'])} chars")
    print(f"  Sentences: {len(sentences)}")
    print(f"\n  Review/edit: output/draft/script.md")
    print(f"  Then run:    python main.py slides")


# ─── Step 3: Slides ─────────────────────────────────────────────

def cmd_slides():
    """Design slide structure from sentences.json → slides.json."""
    from algo.agents.slide_designer import generate_slides, reconstruct_with_text
    from algo.agents.script_writer import split_sentences

    ensure_dirs()
    problem = load_json("problem.json")

    script_text = load_text("script.md")
    lines = script_text.split("\n", 1)
    title = lines[0].strip()
    body = lines[1].strip() if len(lines) > 1 else ""

    sentences = split_sentences(body)
    save_json(sentences, "sentences.json")

    print(f"\n[Step 3] Designing slides ({len(sentences)} sentences)...")
    slides = generate_slides(problem, sentences, title)
    save_json(slides, "slides.json")

    slides_full = reconstruct_with_text(slides, sentences)
    save_json(slides_full, "slides_full.json")

    print(f"  Slides: {len(slides)}")
    for s in slides:
        r = s["voice_over_narrative"]
        print(f"    [{s['index']}] {s['type']:20s}  sentences {r[0]}-{r[1]}")
    print(f"\n  Review/edit: output/draft/slides.json")
    print(f"  Then run:    python main.py tts")


# ─── Step 4: TTS ────────────────────────────────────────────────

def cmd_tts():
    """Clean text for TTS and synthesize audio → audio/*.mp3."""
    from shared.tts_cleaner import clean_for_tts
    from shared.tts_engine import synthesize_slide_audio

    ensure_dirs()
    sentences = load_json("sentences.json")
    slides_full = load_json("slides_full.json")

    print(f"\n[Step 4a] Cleaning text for TTS...")
    cleaned = clean_for_tts(sentences)
    save_json(cleaned, "tts_cleaned.json")
    cleaned_map = {item["index"]: item["cleaned_text"] for item in cleaned}

    import glob
    for old_mp3 in glob.glob(os.path.join(config.AUDIO_DIR, "slide_*.mp3")):
        os.remove(old_mp3)

    print(f"\n[Step 4b] Synthesizing audio for {len(slides_full)} slides...")
    import time as _time
    for si, slide in enumerate(slides_full):
        idx = slide["index"]
        start, end = slide["voice_over_narrative"]
        tts_text = "".join(cleaned_map.get(i, "") for i in range(start, end + 1))

        if not tts_text.strip():
            print(f"  [Slide {idx}] Warning: empty TTS text, skipping")
            continue

        if si > 0:
            _time.sleep(2)

        print(f"  [Slide {idx}] Synthesizing ({len(tts_text)} chars)...")
        synthesize_slide_audio(idx, tts_text, config.AUDIO_DIR)
        print(f"  [Slide {idx}] Done: output/audio/slide_{idx:03d}.mp3")

    print(f"\n  Audio files in: output/audio/")
    print(f"  Next: python main.py render")


# ─── Step 4.5: Timestamps ──────────────────────────────────────

def cmd_timestamps():
    """Extract per-sentence timestamps from audio using Whisper."""
    from shared.timestamp import get_slide_timestamps

    ensure_dirs()
    slides_full = load_json("slides_full.json")
    sentences = load_json("sentences.json")
    sent_map = {s["list_index"]: s["sentence"] for s in sentences}

    print(f"\n[Step 4.5] Extracting timestamps with Whisper...")
    all_timestamps = {}
    for slide in slides_full:
        idx = slide["index"]
        audio_path = os.path.join(config.AUDIO_DIR, f"slide_{idx:03d}.mp3")
        start, end = slide["voice_over_narrative"]
        slide_sentences = [sent_map.get(i, "") for i in range(start, end + 1)]

        if not slide_sentences or not os.path.exists(audio_path):
            continue

        print(f"  [Slide {idx}] Transcribing ({len(slide_sentences)} sentences)...")
        ts = get_slide_timestamps(audio_path, slide_sentences)
        all_timestamps[str(idx)] = ts

        for t in ts:
            print(f"    {t['start']:.2f}s-{t['end']:.2f}s: {t['sentence'][:30]}...")

    save_json(all_timestamps, "timestamps.json")
    print(f"\n  Next: python main.py render")


# ─── Step 5: Render ─────────────────────────────────────────────

def cmd_render():
    """Calculate durations, build video_data.json, render with Remotion."""
    ensure_dirs()
    slides_full = load_json("slides_full.json")
    problem = load_json("problem.json")
    script_title = load_text("script.md").split("\n", 1)[0].strip()

    # --- Ensure TitleSlide has episode/problem_text/example ---
    episode_label = f"EP.{problem['id']} | {problem['title']}"
    for slide in slides_full:
        if slide["type"] == "TitleSlide":
            props = slide["props"]
            if "episode" not in props or not props["episode"]:
                props["episode"] = episode_label
                print(f"  [Patch] Added episode to TitleSlide: {episode_label}")
            break

    print(f"\n[Step 5a] Calculating durations from audio...")
    public_dir = os.path.join(config.RENDERING_DIR, "public")
    os.makedirs(public_dir, exist_ok=True)

    import glob
    for old_mp3 in glob.glob(os.path.join(public_dir, "*.mp3")):
        os.remove(old_mp3)

    audio_files = []
    for slide in slides_full:
        idx = slide["index"]
        audio_path = os.path.join(config.AUDIO_DIR, f"slide_{idx:03d}.mp3")
        if os.path.exists(audio_path):
            duration_sec = get_audio_duration(audio_path)
            duration_sec = max(duration_sec, 3.0)
            slide["durationInFrames"] = int(duration_sec * config.VIDEO_FPS) + 15

            filename = os.path.basename(audio_path)
            dest = os.path.join(public_dir, filename)
            if not os.path.exists(dest) or os.path.getmtime(audio_path) > os.path.getmtime(dest):
                shutil.copy2(audio_path, dest)
            audio_files.append(filename)
        else:
            slide["durationInFrames"] = 4 * config.VIDEO_FPS
            print(f"  [Slide {idx}] No audio, using 4s default")

        print(f"  [Slide {idx}] {slide['durationInFrames']} frames ({slide['durationInFrames'] / config.VIDEO_FPS:.1f}s)")

    sentences = load_json("sentences.json")
    timestamps_path = os.path.join(config.DRAFT_DIR, "timestamps.json")
    timestamps = {}
    if os.path.exists(timestamps_path):
        with open(timestamps_path, "r", encoding="utf-8") as f:
            timestamps = json.load(f)
        print(f"  Loaded timestamps from {timestamps_path}")

    for slide in slides_full:
        start, end = slide["voice_over_narrative"]
        slide["subtitles"] = [
            sentences[i]["sentence"] for i in range(start, end + 1) if i < len(sentences)
        ]
        ts_key = str(slide["index"])
        if ts_key in timestamps:
            slide["sentenceTimestamps"] = timestamps[ts_key]

    # --- Hook + Intro slides (auto-injected, not in slides_full) ---
    keyword = config.get_episode_keyword(problem.get("tags", []))
    from shared.tts_engine import synthesize_intro_audio

    # Extract code preview from CodeSlide (for hook background)
    code_preview = ""
    for slide in slides_full:
        if slide["type"] == "CodeSlide":
            code_preview = slide["props"].get("code", "")
            break

    # --- Hook slide ---
    hook_text = config.get_hook_text(
        problem["difficulty"], keyword, str(problem["id"])
    )

    hook_audio_path = os.path.join(config.AUDIO_DIR, "hook.mp3")
    regen_hook = False
    hook_text_path = os.path.join(config.AUDIO_DIR, "hook_text.txt")
    if os.path.exists(hook_text_path):
        with open(hook_text_path, "r", encoding="utf-8") as f:
            if f.read().strip() != hook_text.strip():
                regen_hook = True
    else:
        regen_hook = True

    if not os.path.exists(hook_audio_path) or regen_hook:
        print(f"\n[Step 5a+] Generating hook audio...")
        print(f"  Text: {hook_text}")
        synthesize_intro_audio(hook_text, hook_audio_path)
        with open(hook_text_path, "w", encoding="utf-8") as f:
            f.write(hook_text)

    hook_audio_file = "hook.mp3"
    dest = os.path.join(public_dir, hook_audio_file)
    if os.path.exists(hook_audio_path):
        shutil.copy2(hook_audio_path, dest)
        hook_duration_sec = get_audio_duration(hook_audio_path)
        hook_duration_sec = max(hook_duration_sec, config.HOOK_DURATION)
    else:
        hook_duration_sec = config.HOOK_DURATION
    hook_frames = int(hook_duration_sec * config.VIDEO_FPS) + 10

    hook_slide = {
        "index": -1,
        "type": "HookSlide",
        "voice_over_narrative": [-1, -1],
        "durationInFrames": hook_frames,
        "props": {
            "hook_text": hook_text,
            "difficulty": problem["difficulty"],
            "episode": episode_label,
            "code_preview": code_preview,
        },
        "subtitles": [hook_text],
    }
    print(f"  [Hook] {hook_frames} frames ({hook_frames / config.VIDEO_FPS:.1f}s) — {hook_text}")

    # --- Intro slide ---
    intro_text = config.SERIES_INTRO_TEMPLATE.format(keyword=keyword)

    intro_audio_path = os.path.join(config.AUDIO_DIR, "intro.mp3")
    regen_intro = False
    intro_text_path = os.path.join(config.AUDIO_DIR, "intro_text.txt")
    if os.path.exists(intro_text_path):
        with open(intro_text_path, "r", encoding="utf-8") as f:
            if f.read().strip() != intro_text.strip():
                regen_intro = True
    else:
        regen_intro = True

    if not os.path.exists(intro_audio_path) or regen_intro:
        print(f"\n[Step 5a+] Generating intro audio...")
        print(f"  Text: {intro_text}")
        synthesize_intro_audio(intro_text, intro_audio_path)
        with open(intro_text_path, "w", encoding="utf-8") as f:
            f.write(intro_text)

    intro_audio_file = "intro.mp3"
    dest = os.path.join(public_dir, intro_audio_file)
    if os.path.exists(intro_audio_path):
        shutil.copy2(intro_audio_path, dest)
        intro_duration_sec = get_audio_duration(intro_audio_path)
        intro_duration_sec = max(intro_duration_sec, config.SERIES_INTRO_DURATION)
    else:
        intro_duration_sec = config.SERIES_INTRO_DURATION
    intro_frames = int(intro_duration_sec * config.VIDEO_FPS) + 15

    intro_slide = {
        "index": 0,
        "type": "IntroSlide",
        "voice_over_narrative": [-1, -1],
        "durationInFrames": intro_frames,
        "props": {
            "seriesName": config.SERIES_NAME,
            "episode": episode_label,
            "subtitle": "",
            "keyword": keyword,
        },
        "subtitles": [intro_text],
    }
    print(f"  [Intro] {intro_frames} frames ({intro_frames / config.VIDEO_FPS:.1f}s)")

    all_slides = [hook_slide, intro_slide] + slides_full
    all_audio = [hook_audio_file, intro_audio_file] + audio_files

    video_data = {
        "title": f"{config.SERIES_NAME}｜EP.{problem['id']}: {script_title}",
        "problem": {
            "id": problem["id"],
            "difficulty": problem["difficulty"],
            "tags": problem["tags"][:3],
        },
        "slides": all_slides,
        "audioFiles": all_audio,
    }
    save_json(video_data, "video_data.json")

    props_data = {"data": video_data}
    props_path = os.path.join(config.RENDERING_DIR, "public", "props.json")
    os.makedirs(os.path.dirname(props_path), exist_ok=True)
    with open(props_path, "w", encoding="utf-8") as f:
        json.dump(props_data, f, ensure_ascii=False, indent=2)

    total_frames = sum(s["durationInFrames"] for s in all_slides)
    total_sec = total_frames / config.VIDEO_FPS
    print(f"\n  Total: {total_frames} frames ({total_sec:.0f}s / {total_sec / 60:.1f}min)")

    print(f"\n[Step 5b] Rendering with Remotion...")
    output_video = os.path.join(config.VIDEO_DIR, "algo_video.mp4")
    render_cmd = [
        "npx", "remotion", "render",
        "AlgoVideo",
        output_video,
        "--props", props_path,
        "--codec", "h264",
        "--crf", "16",
    ]
    subprocess.run(render_cmd, cwd=config.RENDERING_DIR, check=True)

    print(f"\n  Video: {output_video}")

    # --- Thumbnail still image ---
    print(f"\n[Step 5b+] Generating thumbnail...")
    summary_slide = None
    for s in slides_full:
        if s["type"] == "SummarySlide":
            summary_slide = s
            break
    complexity = summary_slide["props"].get("complexity") if summary_slide else None

    thumb_props = {
        "title": script_title,
        "difficulty": problem["difficulty"],
        "keyword": keyword,
        "episode": episode_label,
        "complexity": complexity,
        "code_preview": code_preview,
    }
    thumb_props_path = os.path.join(public_dir, "thumb_props.json")
    with open(thumb_props_path, "w", encoding="utf-8") as f:
        json.dump(thumb_props, f, ensure_ascii=False, indent=2)

    thumb_output = os.path.join(config.VIDEO_DIR, "thumbnail.png")
    thumb_cmd = [
        "npx", "remotion", "still",
        "Thumbnail",
        thumb_output,
        "--props", thumb_props_path,
    ]
    subprocess.run(thumb_cmd, cwd=config.RENDERING_DIR, check=True)
    print(f"  Thumbnail: {thumb_output}")

    # --- Generate publish info (title + description) ---
    print(f"\n[Step 5c] Generating publish info...")
    publish_info = generate_publish_info(problem, script_title)
    publish_path = save_json(publish_info, "publish.json")
    print(f"\n{'=' * 60}")
    print(f"  标题: {publish_info['title']}")
    print(f"  简介: {publish_info['description']}")
    print(f"  标签: {' '.join(publish_info['hashtags'])}")
    print(f"{'=' * 60}")
    print(f"\n  Video:     {output_video}")
    print(f"  Thumbnail: {thumb_output}")
    print(f"  Next:  python main.py subtitle")


def generate_publish_info(problem: dict, script_title: str) -> dict:
    """Generate video title + description for publishing."""
    import anthropic

    prompt_path = os.path.join(config.PROJECT_ROOT, "algo", "prompts", "publish_info.md")
    with open(prompt_path, "r", encoding="utf-8") as f:
        system_prompt = f.read()

    difficulty_map = {"Easy": "简单题", "Medium": "中等题", "Hard": "困难题"}
    diff_cn = difficulty_map.get(problem["difficulty"], problem["difficulty"])

    user_msg = (
        f"#{problem['id']} {problem['title']}, {problem['difficulty']}, "
        f"{problem['tags']}, 脚本标题「{script_title}」"
    )

    client = anthropic.Anthropic(api_key=config.ANTHROPIC_API_KEY)
    message = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=300,
        system=system_prompt,
        messages=[{"role": "user", "content": user_msg}],
    )

    raw = message.content[0].text.strip()
    if "```" in raw:
        lines = raw.split("\n")
        jlines = []
        inside = False
        for line in lines:
            if line.startswith("```") and not inside:
                inside = True
                continue
            elif line.startswith("```") and inside:
                break
            elif inside:
                jlines.append(line)
        raw = "\n".join(jlines)

    result = json.loads(raw)

    title = f"{config.SERIES_NAME}｜EP.{problem['id']}: {script_title}"

    return {
        "title": title,
        "description": result.get("description", ""),
        "hashtags": result.get("hashtags", ["#算法", "#编程", "#面试"]),
    }


# ─── Step 6: Subtitle ───────────────────────────────────────────

def cmd_subtitle():
    """Generate subtitles from audio and burn into video."""
    from shared.subtitle_generator import generate_srt, burn_subtitles

    ensure_dirs()
    slides_full = load_json("slides_full.json")

    audio_paths = []
    for slide in slides_full:
        p = os.path.join(config.AUDIO_DIR, f"slide_{slide['index']:03d}.mp3")
        if os.path.exists(p):
            audio_paths.append(p)

    if not audio_paths:
        print("  Error: no audio files found in output/audio/")
        sys.exit(1)

    print(f"\n[Step 6a] Concatenating {len(audio_paths)} audio files...")
    audio_concat = os.path.join(config.OUTPUT_DIR, "full_audio.mp3")
    _concat_audio(audio_paths, audio_concat)

    print(f"\n[Step 6b] Generating subtitles...")
    srt_path = os.path.join(config.OUTPUT_DIR, "subtitles.srt")
    generate_srt(audio_concat, srt_path)

    print(f"\n[Step 6c] Burning subtitles into video...")
    input_video = os.path.join(config.VIDEO_DIR, "algo_video.mp4")
    if not os.path.exists(input_video):
        print(f"  Error: {input_video} not found. Run 'python main.py render' first.")
        sys.exit(1)

    final_video = os.path.join(config.OUTPUT_DIR, "final_video.mp4")
    burn_subtitles(input_video, srt_path, final_video)

    print(f"\n{'=' * 60}")
    print(f"  Done! → {final_video}")
    print(f"{'=' * 60}")


# ─── Granular regen commands ────────────────────────────────────

def cmd_regen_slide(slide_index: int):
    """Regenerate a single slide's design in slides.json (keeps other slides)."""
    from algo.agents.slide_designer import generate_slides, reconstruct_with_text
    from algo.agents.script_writer import split_sentences

    slides = load_json("slides.json")
    problem = load_json("problem.json")
    script_text = load_text("script.md")
    title = script_text.split("\n", 1)[0].strip()
    body = script_text.split("\n", 1)[1].strip() if "\n" in script_text else ""
    sentences = split_sentences(body)

    target = None
    for s in slides:
        if s["index"] == slide_index:
            target = s
            break

    if not target:
        print(f"  Error: slide {slide_index} not found (available: {[s['index'] for s in slides]})")
        sys.exit(1)

    start, end = target["voice_over_narrative"]
    sub_sentences = [s for s in sentences if start <= s["list_index"] <= end]

    print(f"\n[Regen] Regenerating slide {slide_index} (sentences {start}-{end})...")
    from algo.agents.slide_designer import generate_slides as gen
    import anthropic

    client = anthropic.Anthropic(api_key=config.ANTHROPIC_API_KEY)
    from algo.agents.slide_designer import load_prompt
    system_prompt = load_prompt()

    user_content = (
        f"请只为以下句子设计**一张**幻灯片。\n\n"
        f"算法题：{problem['title']}（{problem['difficulty']}）\n\n"
        f"句子：\n```json\n{json.dumps(sub_sentences, ensure_ascii=False, indent=2)}\n```\n\n"
        f"voice_over_narrative 必须是 [{start}, {end}]。只输出一个 JSON 对象（不是数组）。"
    )

    message = client.messages.create(
        model=config.SLIDE_DESIGN_MODEL,
        max_tokens=2048,
        system=system_prompt,
        messages=[{"role": "user", "content": user_content}],
    )

    raw = message.content[0].text.strip()
    if raw.startswith("```"):
        lines = raw.split("\n")
        jlines = []
        inside = False
        for line in lines:
            if line.startswith("```") and not inside:
                inside = True
                continue
            elif line.startswith("```") and inside:
                break
            elif inside:
                jlines.append(line)
        raw = "\n".join(jlines)

    new_slide = json.loads(raw)
    new_slide["index"] = slide_index
    new_slide["voice_over_narrative"] = [start, end]

    for i, s in enumerate(slides):
        if s["index"] == slide_index:
            slides[i] = new_slide
            break

    save_json(slides, "slides.json")
    slides_full = reconstruct_with_text(slides, sentences)
    save_json(slides_full, "slides_full.json")

    print(f"  New slide {slide_index}: type={new_slide['type']}")
    print(f"  Updated: slides.json, slides_full.json")
    print(f"  Next: python main.py tts  (or render if audio unchanged)")


def cmd_regen_audio(slide_index: int):
    """Re-synthesize audio for a single slide."""
    from shared.tts_cleaner import clean_for_tts
    from shared.tts_engine import synthesize_slide_audio

    slides_full = load_json("slides_full.json")
    sentences = load_json("sentences.json")

    target = None
    for s in slides_full:
        if s["index"] == slide_index:
            target = s
            break

    if not target:
        print(f"  Error: slide {slide_index} not found")
        sys.exit(1)

    start, end = target["voice_over_narrative"]
    sub_sentences = [s for s in sentences if start <= s["list_index"] <= end]

    print(f"\n[Regen Audio] Cleaning + synthesizing slide {slide_index}...")
    cleaned = clean_for_tts(sub_sentences)
    tts_text = "".join(item["cleaned_text"] for item in cleaned)

    if not tts_text.strip():
        print(f"  Error: empty TTS text for slide {slide_index}")
        sys.exit(1)

    synthesize_slide_audio(slide_index, tts_text, config.AUDIO_DIR)
    print(f"  Done: output/audio/slide_{slide_index:03d}.mp3")
    print(f"  Next: python main.py render")


def cmd_preview():
    """Launch Remotion Studio for visual preview."""
    props_path = os.path.join(config.RENDERING_DIR, "public", "props.json")
    cmd = ["npx", "remotion", "studio", "--port", "3123"]
    if os.path.exists(props_path):
        cmd += ["--props", props_path]
        print(f"\n[Preview] Loading props from {props_path}")
    else:
        print("\n[Preview] No props.json found, using sample data")
    print("  Press Ctrl+C to stop.\n")
    subprocess.run(cmd, cwd=config.RENDERING_DIR)


# ─── All-in-one ─────────────────────────────────────────────────

def cmd_all(problem_input: str):
    """Run the full pipeline end-to-end."""
    start_time = time.time()
    cmd_fetch(problem_input)
    cmd_script()
    cmd_slides()
    cmd_tts()
    cmd_timestamps()
    cmd_render()
    cmd_subtitle()
    elapsed = time.time() - start_time
    print(f"\n  Total time: {int(elapsed // 60)}m {int(elapsed % 60)}s")


# ─── Utility ────────────────────────────────────────────────────

def _concat_audio(paths: list, output: str):
    list_file = output + ".txt"
    with open(list_file, "w") as f:
        for p in paths:
            f.write(f"file '{p}'\n")
    subprocess.run([
        "ffmpeg", "-y", "-f", "concat", "-safe", "0",
        "-i", list_file, "-c", "copy", output,
    ], capture_output=True, check=True)
    os.remove(list_file)


# ─── CLI ────────────────────────────────────────────────────────

USAGE = """
AlgoVideo — 拉小米带你学算法

═══ Algo track (LeetCode 解题视频) ═══
  python main.py fetch <id|slug>     Fetch problem from LeetCode
  python main.py script              Generate spoken script
  python main.py slides              Design slide structure
  python main.py tts                 Clean text + synthesize audio
  python main.py timestamps          Extract sentence timestamps with Whisper
  python main.py render              Render video with Remotion
  python main.py subtitle            Generate & burn subtitles

  python main.py regen-slide <N>     Regenerate one slide's design
  python main.py regen-audio <N>     Re-synthesize one slide's audio
  python main.py preview             Open Remotion Studio

  python main.py all <id|slug>       Run everything end-to-end

  Workflow:
    fetch → script (edit) → slides (edit) → tts → timestamps → render → subtitle

═══ Concept track (CS 概念解释视频，如 RAG/Redis/死锁) ═══
  python main.py concept list                        题材池总览
  python main.py concept add "<题目>"                  加进 ideas
  python main.py concept evaluate "<题目>"             快速可行性评估
  python main.py concept new <slug>                   新建空白 knowledge bank
  python main.py concept research <slug>              Claude 生成 knowledge bank
  python main.py concept                              查看所有 concept 子命令
"""

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(USAGE)
        sys.exit(0)

    command = sys.argv[1]

    # ─── New track: concept videos (RAG, Redis, etc) ───────────
    # Dispatched into tracks/concept.py — keeps algo track untouched.
    if command == "concept":
        from concept import pipeline as concept_track
        concept_track.dispatch(sys.argv[2:])
        sys.exit(0)

    # ─── Legacy commands (algo track, default) ─────────────────
    if command == "fetch":
        if len(sys.argv) < 3:
            print("Error: fetch requires a problem ID or slug")
            sys.exit(1)
        cmd_fetch(sys.argv[2])

    elif command == "script":
        cmd_script()

    elif command == "slides":
        cmd_slides()

    elif command == "tts":
        cmd_tts()

    elif command == "timestamps":
        cmd_timestamps()

    elif command == "render":
        cmd_render()

    elif command == "subtitle":
        cmd_subtitle()

    elif command == "regen-slide":
        if len(sys.argv) < 3:
            print("Error: regen-slide requires a slide number")
            sys.exit(1)
        cmd_regen_slide(int(sys.argv[2]))

    elif command == "regen-audio":
        if len(sys.argv) < 3:
            print("Error: regen-audio requires a slide number")
            sys.exit(1)
        cmd_regen_audio(int(sys.argv[2]))

    elif command == "preview":
        cmd_preview()

    elif command == "all":
        if len(sys.argv) < 3:
            print("Error: all requires a problem ID or slug")
            sys.exit(1)
        cmd_all(sys.argv[2])

    else:
        print(f"Unknown command: {command}")
        print(USAGE)
        sys.exit(1)
