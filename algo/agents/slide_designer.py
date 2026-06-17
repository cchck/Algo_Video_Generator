"""Design slide structure from script sentences using Claude."""

import os
import json
import anthropic
import config


def load_prompt() -> str:
    path = os.path.join(config.PROJECT_ROOT, "algo", "prompts", "slide_designer.md")
    with open(path, "r", encoding="utf-8") as f:
        return f.read()


def load_schema() -> dict:
    path = os.path.join(config.PROJECT_ROOT, "algo", "schemas", "slides_schema.json")
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def generate_slides(problem: dict, sentences: list[dict], script_title: str) -> list:
    """
    Takes problem metadata and indexed sentences, returns slide structure JSON.
    """
    client = anthropic.Anthropic(api_key=config.ANTHROPIC_API_KEY)
    system_prompt = load_prompt()
    total = len(sentences)

    user_content = (
        f"## 算法题元数据\n"
        f"- 题号：{problem['id']}\n"
        f"- 标题：{problem['title']}\n"
        f"- 难度：{problem['difficulty']}\n"
        f"- 分类：{', '.join(problem['tags'])}\n"
        f"- 视频标题：{script_title}\n"
        f"- 代码模板：\n```python\n{problem['code_template']}\n```\n\n"
        f"## 句子列表（共 {total} 句，索引 0 到 {total - 1}）\n\n"
        f"```json\n{json.dumps(sentences, ensure_ascii=False, indent=2)}\n```"
    )

    for attempt in range(1, config.MAX_RETRIES + 1):
        print(f"  [Slides] Attempt {attempt}/{config.MAX_RETRIES}...")

        message = client.messages.create(
            model=config.SLIDE_DESIGN_MODEL,
            max_tokens=8192,
            system=system_prompt,
            messages=[{"role": "user", "content": user_content}],
        )

        raw_text = message.content[0].text.strip()
        raw_text = _extract_json(raw_text)

        try:
            slides = json.loads(raw_text)
        except json.JSONDecodeError as e:
            print(f"  [Slides] JSON parse error: {e}")
            slides = _try_fix_json(raw_text)
            if slides is None:
                if attempt < config.MAX_RETRIES:
                    user_content += (
                        "\n\n重要：你的输出必须是合法的 JSON 数组。"
                        "所有字符串值中的双引号必须用 \\\" 转义。只输出 JSON。"
                    )
                    continue
                raise

        slides = _repair_indices(slides, total)
        valid, msg = _validate_indices(slides, total)

        if valid:
            print(f"  [Slides] Validation passed: {len(slides)} slides")
            return slides
        else:
            print(f"  [Slides] Validation failed: {msg}")
            if attempt < config.MAX_RETRIES:
                user_content += f"\n\n上次生成的结构有问题：{msg}。请修正后重新输出。"

    print("  [Slides] Warning: returning best-effort structure")
    return slides


def reconstruct_with_text(slides: list, sentences: list[dict]) -> list:
    """Add voice_over_text to each slide from sentence indices."""
    result = []
    for slide in slides:
        s = dict(slide)
        start, end = s["voice_over_narrative"]
        texts = []
        for idx in range(start, end + 1):
            if idx < len(sentences):
                texts.append(sentences[idx]["sentence"])
        s["voice_over_text"] = "".join(texts)
        result.append(s)
    return result


def _extract_json(text: str) -> str:
    if text.startswith("```"):
        lines = text.split("\n")
        json_lines = []
        inside = False
        for line in lines:
            if line.startswith("```") and not inside:
                inside = True
                continue
            elif line.startswith("```") and inside:
                break
            elif inside:
                json_lines.append(line)
        return "\n".join(json_lines)
    return text


def _try_fix_json(raw: str):
    import re
    try:
        fixed = raw
        fixed = re.sub(r',\s*([}\\]])', r'\1', fixed)
        # Replace smart quotes with ASCII quotes
        for sq in ['\u201c', '\u201d']:
            fixed = fixed.replace(sq, '"')
        for sq in ['\u2018', '\u2019']:
            fixed = fixed.replace(sq, "'")
        return json.loads(fixed)
    except (json.JSONDecodeError, Exception):
        return None

def _repair_indices(slides: list, total: int) -> list:
    slides.sort(key=lambda s: s["voice_over_narrative"][0])
    repaired = []
    expected = 0
    for i, slide in enumerate(slides):
        start, end = slide["voice_over_narrative"]
        start = max(0, min(start, total - 1))
        end = max(start, min(end, total - 1))
        if start > expected:
            start = expected
        elif start < expected:
            start = expected
            if end < start:
                end = start
        slide["voice_over_narrative"] = [start, end]
        slide["index"] = i + 1
        expected = end + 1
        repaired.append(slide)
    if repaired and repaired[-1]["voice_over_narrative"][1] < total - 1:
        repaired[-1]["voice_over_narrative"][1] = total - 1
    return repaired


def _validate_indices(slides: list, total: int) -> tuple[bool, str]:
    used = set()
    for slide in slides:
        start, end = slide["voice_over_narrative"]
        for idx in range(start, end + 1):
            if idx in used:
                return False, f"Sentence {idx} used more than once"
            used.add(idx)
    missing = set(range(total)) - used
    if missing:
        return False, f"Missing sentences: {sorted(missing)}"
    extra = used - set(range(total))
    if extra:
        return False, f"Out-of-range sentences: {sorted(extra)}"
    return True, "OK"
