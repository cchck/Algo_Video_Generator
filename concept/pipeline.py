"""Concept video track — workflow for explainer videos (RAG, Redis, deadlock…).

Distinct from the LeetCode algorithm track. Commands:

  python main.py concept list
  python main.py concept add "<title>" [--slug SLUG] [--priority high|medium|low]
  python main.py concept new <slug>          # create empty knowledge bank
  python main.py concept research <slug>     # Claude → knowledge bank YAML
  python main.py concept evaluate "<title>"  # quick viability check, no files

All topics are tracked in `prompts/concept/topics.yaml`.
Each researched topic gets a YAML at `prompts/concept/knowledge/<slug>.yaml`.
"""

from __future__ import annotations

import os
import re
import sys
import shutil
import datetime
from typing import Optional

import yaml

import config


# ─── Paths ──────────────────────────────────────────────────────

CONCEPT_DIR = os.path.join(config.PROJECT_ROOT, "concept")
TOPICS_FILE = os.path.join(CONCEPT_DIR, "topics.yaml")
KNOWLEDGE_DIR = os.path.join(CONCEPT_DIR, "knowledge")
TEMPLATE_FILE = os.path.join(KNOWLEDGE_DIR, "_template.yaml")
RESEARCH_PROMPT = os.path.join(CONCEPT_DIR, "prompts", "research.md")
SCRIPT_PROMPT = os.path.join(CONCEPT_DIR, "prompts", "script.md")
COMMON_DIR = os.path.join(KNOWLEDGE_DIR, "_common")
COMMON_FILES = ["glossary.yaml", "companies.yaml", "tech_events.yaml"]

VALID_STATUSES = ["idea", "researched", "scripted", "rendered", "published"]
VALID_PRIORITIES = ["high", "medium", "low"]


# ─── Pretty printing ────────────────────────────────────────────

class Color:
    GREEN = "\033[92m"
    YELLOW = "\033[93m"
    BLUE = "\033[94m"
    GRAY = "\033[90m"
    RED = "\033[91m"
    BOLD = "\033[1m"
    RESET = "\033[0m"


def _c(s: str, color: str) -> str:
    if not sys.stdout.isatty():
        return s
    return f"{color}{s}{Color.RESET}"


# ─── YAML helpers ───────────────────────────────────────────────

def _load_yaml(path: str) -> dict:
    if not os.path.exists(path):
        return {}
    with open(path, "r", encoding="utf-8") as f:
        data = yaml.safe_load(f) or {}
    return data


def _save_yaml(path: str, data: dict) -> None:
    """Atomic YAML write (tmpfile + rename)."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp_path = path + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        yaml.safe_dump(
            data,
            f,
            allow_unicode=True,
            sort_keys=False,
            default_flow_style=False,
            indent=2,
        )
    os.replace(tmp_path, path)


def _load_topics() -> dict:
    """Returns the topics.yaml content with a guaranteed `topics:` list."""
    data = _load_yaml(TOPICS_FILE)
    if "topics" not in data or not isinstance(data["topics"], list):
        data["topics"] = []
    return data


def _save_topics(data: dict) -> None:
    _save_yaml(TOPICS_FILE, data)


# ─── Slug + lookup ──────────────────────────────────────────────

_SLUG_PATTERN = re.compile(r"^[a-z][a-z0-9-]{0,40}$")
_LEADING_EN = re.compile(r"^([A-Za-z][A-Za-z0-9]*)")


def _suggest_slug(title: str) -> Optional[str]:
    """Best-effort slug from title. Returns None if can't auto-determine."""
    title = title.strip()
    m = _LEADING_EN.match(title)
    if m:
        return m.group(1).lower()
    return None


def _validate_slug(slug: str) -> bool:
    return bool(_SLUG_PATTERN.match(slug))


def _find_topic(topics: list, slug: str) -> Optional[dict]:
    for t in topics:
        if t.get("slug") == slug:
            return t
    return None


# ─── Commands ───────────────────────────────────────────────────

def cmd_list(args: list[str]) -> None:
    """Show all topics grouped by status."""
    data = _load_topics()
    topics = data["topics"]

    if not topics:
        print(_c("题材池空空如也。", Color.GRAY))
        print(f'  提示：python main.py concept add "你的题目"')
        return

    by_status: dict[str, list[dict]] = {s: [] for s in VALID_STATUSES}
    for t in topics:
        s = t.get("status", "idea")
        by_status.setdefault(s, []).append(t)

    print(_c("\n📺 拉小米概念视频题材池", Color.BOLD))
    print(_c("═" * 60, Color.GRAY))

    icons = {
        "published": ("✅", Color.GREEN, "已发布"),
        "rendered":  ("🎬", Color.BLUE, "已渲染"),
        "scripted":  ("📝", Color.BLUE, "已写脚本"),
        "researched":("📋", Color.YELLOW, "已 research"),
        "idea":      ("💡", Color.GRAY, "想法池"),
    }

    for status in ["published", "rendered", "scripted", "researched", "idea"]:
        items = by_status.get(status, [])
        if not items:
            continue
        icon, color, label = icons[status]
        print(f"\n{icon} {_c(label, color)} ({len(items)})")
        for t in items:
            slug = t.get("slug", "?")
            title = t.get("title", "")
            ep = t.get("episode")
            ep_str = f"EP.{ep}" if ep else "  --"
            priority = t.get("priority")
            pri_str = f" [{_c(priority, Color.YELLOW)}]" if priority else ""
            note = t.get("notes")
            note_str = f" {_c('— ' + note, Color.GRAY)}" if note else ""
            print(f"  {ep_str}  {_c(slug.ljust(16), Color.BOLD)}{title}{pri_str}{note_str}")

    print(_c("\n" + "═" * 60, Color.GRAY))
    total = len(topics)
    pub = len(by_status.get("published", []))
    print(f"总计 {total} 个题材 · {pub} 已发布 · "
          f"计划中 {total - pub} 个")


def cmd_add(args: list[str]) -> None:
    """Append a new idea to topics.yaml.

    Usage:
        python main.py concept add "<title>" [--slug SLUG]
                                              [--priority high|medium|low]
                                              [--note "..."]
    """
    if not args:
        print(_c("Error: 缺少题目。用法:", Color.RED))
        print('  python main.py concept add "你的题目"')
        sys.exit(1)

    # Parse args: first positional = title, rest are --flags
    title = args[0]
    slug = None
    priority = None
    note = None

    i = 1
    while i < len(args):
        flag = args[i]
        if flag == "--slug" and i + 1 < len(args):
            slug = args[i + 1]
            i += 2
        elif flag == "--priority" and i + 1 < len(args):
            priority = args[i + 1]
            i += 2
        elif flag == "--note" and i + 1 < len(args):
            note = args[i + 1]
            i += 2
        else:
            print(_c(f"Error: 未知参数 '{flag}'", Color.RED))
            sys.exit(1)

    # Resolve slug
    if slug is None:
        slug = _suggest_slug(title)
        if slug is None:
            print(_c("Error: 无法从中文标题自动生成 slug。", Color.RED))
            print(f'  请显式指定: --slug rag')
            sys.exit(1)

    if not _validate_slug(slug):
        print(_c(f"Error: slug '{slug}' 不合法。", Color.RED))
        print("  规则：小写字母开头，只能含小写字母/数字/连字符，≤41 字符")
        sys.exit(1)

    if priority and priority not in VALID_PRIORITIES:
        print(_c(f"Error: priority 必须是 {VALID_PRIORITIES} 之一", Color.RED))
        sys.exit(1)

    # Load + dedupe
    data = _load_topics()
    if _find_topic(data["topics"], slug):
        print(_c(f"Error: slug '{slug}' 已存在", Color.RED))
        print(f'  python main.py concept list  # 查看现有题材')
        sys.exit(1)

    entry = {
        "slug": slug,
        "title": title,
        "status": "idea",
        "created_at": datetime.date.today().isoformat(),
    }
    if priority:
        entry["priority"] = priority
    if note:
        entry["notes"] = note

    data["topics"].append(entry)
    _save_topics(data)

    print(_c(f"✓ 已添加: {slug}", Color.GREEN), f"  {title}")
    print(f'  Next: python main.py concept research {slug}')


def cmd_new(args: list[str]) -> None:
    """Create an empty knowledge bank from template.

    Usage: python main.py concept new <slug>
    """
    if not args:
        print(_c("Error: 缺少 slug。用法: python main.py concept new <slug>", Color.RED))
        sys.exit(1)

    slug = args[0]
    if not _validate_slug(slug):
        print(_c(f"Error: slug '{slug}' 不合法", Color.RED))
        sys.exit(1)

    target = os.path.join(KNOWLEDGE_DIR, f"{slug}.yaml")
    if os.path.exists(target):
        print(_c(f"Error: {target} 已存在", Color.RED))
        sys.exit(1)

    if not os.path.exists(TEMPLATE_FILE):
        print(_c(f"Error: 模板缺失 {TEMPLATE_FILE}", Color.RED))
        sys.exit(1)

    shutil.copy2(TEMPLATE_FILE, target)
    config.set_current_job("concept", slug)
    print(_c(f"✓ 已创建空白 knowledge bank: {target}", Color.GREEN))
    print(f"  Job: concept/{slug}")
    print("  手填或运行:")
    print(f'  python main.py concept research {slug}')


def cmd_research(args: list[str]) -> None:
    """Call Claude to generate a knowledge bank YAML for the given concept.

    Usage:
        python main.py concept research <slug>           # 已在 topics.yaml
        python main.py concept research "<full title>"    # 自动 add + research
    """
    if not args:
        print(_c("Error: 缺少参数", Color.RED))
        sys.exit(1)

    arg = args[0]
    data = _load_topics()

    # Resolve slug + title.
    # If arg is a valid slug, use it as-is (it may or may not exist in topics).
    # Otherwise treat arg as a title and derive a slug.
    if _validate_slug(arg):
        slug = arg
        topic = _find_topic(data["topics"], slug)
        title = topic.get("title", arg) if topic else arg
    else:
        title = arg
        slug = _suggest_slug(title)
        if slug is None:
            print(_c(f"Error: 无法从 '{title}' 推断 slug。", Color.RED))
            print("  请先用: python main.py concept add \"<title>\" --slug <slug>")
            sys.exit(1)
        topic = _find_topic(data["topics"], slug)

    # Auto-add to topics if missing
    if topic is None:
        topic = {
            "slug": slug,
            "title": title,
            "status": "idea",
            "created_at": datetime.date.today().isoformat(),
        }
        data["topics"].append(topic)
        _save_topics(data)
        print(_c(f"  (auto-added '{slug}' to topics.yaml)", Color.GRAY))

    target = os.path.join(KNOWLEDGE_DIR, f"{slug}.yaml")
    if os.path.exists(target):
        print(_c(f"⚠ {target} 已存在", Color.YELLOW))
        answer = input("  覆盖？[y/N] ").strip().lower()
        if answer != "y":
            print("  已取消。")
            return

    if not os.path.exists(RESEARCH_PROMPT):
        print(_c(f"Error: 缺少 prompt {RESEARCH_PROMPT}", Color.RED))
        sys.exit(1)

    # Call Claude
    print(_c(f"\n[Research] 正在为 '{title}' 生成 knowledge bank...", Color.BLUE))
    try:
        import anthropic
    except ImportError:
        print(_c("Error: anthropic 包未安装。pip install anthropic", Color.RED))
        sys.exit(1)

    if not config.ANTHROPIC_API_KEY:
        print(_c("Error: 缺少 ANTHROPIC_API_KEY。检查 .env", Color.RED))
        sys.exit(1)

    with open(RESEARCH_PROMPT, "r", encoding="utf-8") as f:
        system_prompt = f.read()

    client = anthropic.Anthropic(api_key=config.ANTHROPIC_API_KEY)
    message = client.messages.create(
        model=config.SCRIPT_MODEL,
        max_tokens=8192,
        system=system_prompt,
        messages=[{"role": "user", "content": title}],
    )
    raw = message.content[0].text.strip()

    # Strip markdown code fences if Claude added them despite instructions
    if raw.startswith("```"):
        lines = raw.split("\n")
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].startswith("```"):
            lines = lines[:-1]
        raw = "\n".join(lines)

    # Validate YAML before writing
    try:
        parsed = yaml.safe_load(raw)
        if not isinstance(parsed, dict) or "concept" not in parsed:
            raise ValueError("生成的 YAML 缺少必需字段 'concept'")
    except Exception as e:
        print(_c(f"Error: Claude 输出不是合法 YAML — {e}", Color.RED))
        debug_path = os.path.join(KNOWLEDGE_DIR, f"{slug}.raw.txt")
        with open(debug_path, "w", encoding="utf-8") as f:
            f.write(raw)
        print(f"  原始输出已保存到 {debug_path} 供检查")
        sys.exit(1)

    with open(target, "w", encoding="utf-8") as f:
        f.write(raw)
    print(_c(f"✓ 已保存: {target}", Color.GREEN))

    config.set_current_job("concept", slug)
    print(_c(f"  Job: concept/{slug}", Color.GRAY))

    # Promote status: idea → researched
    if topic.get("status") == "idea":
        topic["status"] = "researched"
        _save_topics(data)
        print(_c(f"  状态: idea → researched", Color.GRAY))

    print(f"\n建议下一步：")
    print(f"  1. 人工 review {target}（5-10 分钟）")
    print(f"  2. python main.py concept script {slug}")


def _read_file(path: str) -> str:
    with open(path, "r", encoding="utf-8") as f:
        return f.read()


def _call_claude(system: str, user: str, model: str, max_tokens: int = 8192) -> str:
    try:
        import anthropic
    except ImportError:
        print(_c("Error: anthropic 包未安装。pip install anthropic", Color.RED))
        sys.exit(1)
    if not config.ANTHROPIC_API_KEY:
        print(_c("Error: 缺少 ANTHROPIC_API_KEY。检查 .env", Color.RED))
        sys.exit(1)
    client = anthropic.Anthropic(api_key=config.ANTHROPIC_API_KEY)
    msg = client.messages.create(
        model=model,
        max_tokens=max_tokens,
        system=system,
        messages=[{"role": "user", "content": user}],
    )
    return msg.content[0].text.strip()


def _strip_md_fences(raw: str) -> str:
    """Strip ```json ... ``` or ```yaml ... ``` if Claude added them."""
    raw = raw.strip()
    if not raw.startswith("```"):
        return raw
    lines = raw.split("\n")
    if lines[0].startswith("```"):
        lines = lines[1:]
    if lines and lines[-1].startswith("```"):
        lines = lines[:-1]
    return "\n".join(lines).strip()


def _repair_json(raw: str) -> str:
    """Fix unescaped double quotes inside JSON string values.

    Claude sometimes outputs: "visual": "ChatGPT 回复"这段话"blah"
    which breaks JSON parsing because the inner " aren't escaped.
    """
    import json as _json
    try:
        _json.loads(raw)
        return raw
    except _json.JSONDecodeError:
        pass

    _KV_RE = re.compile(
        r'^(\s*"(?:[^"\\]|\\.)*"\s*:\s*)'   # key + colon
        r'"'                                  # opening quote of value
        r'(.*)'                               # greedy: rest of line
        r'$',
        re.MULTILINE,
    )

    def _fix_line(m):
        prefix = m.group(1)
        rest = m.group(2)
        # Find the real closing quote: last " before optional , or whitespace at EOL
        # Pattern: the value ends with "  or ",  at the end of the line
        trail_match = re.search(r'"(\s*,?\s*)$', rest)
        if not trail_match:
            return m.group(0)
        split_pos = trail_match.start()
        value_body = rest[:split_pos]
        trail = rest[split_pos + 1:]  # after the closing "
        value_body = value_body.replace('\\"', '\x00')
        value_body = value_body.replace('"', '\\"')
        value_body = value_body.replace('\x00', '\\"')
        return f'{prefix}"{value_body}"{trail}'

    fixed = _KV_RE.sub(_fix_line, raw)
    # Also fix trailing commas before ] or }
    fixed = re.sub(r',\s*([}\]])', r'\1', fixed)
    return fixed


def cmd_script(args: list[str]) -> None:
    """Generate a spoken script from a topic's knowledge bank.

    Usage: python main.py concept script <slug>

    Reads:  prompts/concept/knowledge/<slug>.yaml
            prompts/concept/knowledge/_common/*.yaml
            prompts/concept/script.md
    Writes: <draft_dir>/script.md          # human-readable plain text
            <draft_dir>/script.json        # structured sections + sentences
            <draft_dir>/sentences.json     # flat sentence list (for TTS)
    """
    if not args:
        print(_c("Error: 缺少 slug。用法: python main.py concept script <slug>", Color.RED))
        sys.exit(1)

    slug = args[0]
    if not _validate_slug(slug):
        print(_c(f"Error: slug '{slug}' 不合法", Color.RED))
        sys.exit(1)

    kb_path = os.path.join(KNOWLEDGE_DIR, f"{slug}.yaml")
    if not os.path.exists(kb_path):
        print(_c(f"Error: knowledge bank 不存在 {kb_path}", Color.RED))
        print(f'  先运行: python main.py concept research {slug}')
        sys.exit(1)

    # Set current job — all output goes to output/concept/<slug>/draft/
    config.set_current_job("concept", slug)
    os.makedirs(config.DRAFT_DIR, exist_ok=True)

    # Build the user message: knowledge bank + common files
    parts = [
        "## Knowledge Bank\n",
        "```yaml",
        _read_file(kb_path),
        "```\n",
    ]
    for fname in COMMON_FILES:
        common_path = os.path.join(COMMON_DIR, fname)
        if os.path.exists(common_path):
            parts.append(f"## Common — {fname}\n")
            parts.append("```yaml")
            parts.append(_read_file(common_path))
            parts.append("```\n")

    user_msg = "\n".join(parts)
    system_prompt = _read_file(SCRIPT_PROMPT)

    print(_c(f"\n[Script] 正在为 '{slug}' 生成脚本...", Color.BLUE))
    raw = _call_claude(system_prompt, user_msg, config.SCRIPT_MODEL, max_tokens=8192)
    raw = _strip_md_fences(raw)

    # Parse + validate JSON (with repair for unescaped quotes)
    import json
    try:
        script_data = json.loads(raw)
    except json.JSONDecodeError:
        repaired = _repair_json(raw)
        try:
            script_data = json.loads(repaired)
            print(_c("  (auto-repaired JSON — unescaped quotes fixed)", Color.YELLOW))
        except json.JSONDecodeError as e:
            print(_c(f"Error: Claude 输出不是合法 JSON — {e}", Color.RED))
            debug_path = os.path.join(config.DRAFT_DIR, "script.raw.txt")
            with open(debug_path, "w", encoding="utf-8") as f:
                f.write(raw)
            print(f"  原始输出已保存到 {debug_path}")
            sys.exit(1)

    sections = script_data.get("sections", [])
    if not sections:
        print(_c("Error: 输出缺少 sections", Color.RED))
        sys.exit(1)

    # Save structured JSON
    json_path = os.path.join(config.DRAFT_DIR, "script.json")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(script_data, f, ensure_ascii=False, indent=2)

    # Flatten into sentences.json (for downstream TTS — same shape as algo flow)
    sentences = []
    idx = 0
    for sec in sections:
        for sent in sec.get("sentences", []):
            sentences.append({
                "list_index": idx,
                "sentence": sent.get("text", ""),
                "section": sec.get("section", ""),
                "slide_hint": sent.get("slide_hint", ""),
                "visual": sent.get("visual", ""),
                **{k: v for k, v in sent.items()
                   if k not in ("text", "slide_hint", "visual")},
            })
            idx += 1
    sentences_path = os.path.join(config.DRAFT_DIR, "sentences.json")
    with open(sentences_path, "w", encoding="utf-8") as f:
        json.dump(sentences, f, ensure_ascii=False, indent=2)

    # Save human-readable script.md for review/editing
    md_lines = []
    md_lines.append(f"# {script_data.get('title', slug)}\n")
    md_lines.append(f"> 概念: **{script_data.get('concept', slug)}**  ·  "
                    f"预估时长: {script_data.get('estimated_duration_sec', 0)}s  ·  "
                    f"句数: {len(sentences)}\n")
    md_lines.append("")
    section_titles = {
        "hook":        "1. HOOK 钩子",
        "one_liner":   "2. ONE-LINER 一句话讲清楚",
        "scene":       "3. SCENE 场景对比",
        "analogy":     "4. ANALOGY 类比",
        "mechanism":   "5. MECHANISM 原理",
        "evolution":   "6. EVOLUTION 演进史",
        "application": "7. APPLICATION 应用场景",
        "insight":     "8. INSIGHT 行家门道",
        "summary":     "9. SUMMARY 总结",
        "cta":         "10. CTA 互动",
    }
    for sec in sections:
        title = section_titles.get(sec["section"], sec["section"].upper())
        md_lines.append(f"## {title}\n")
        for sent in sec.get("sentences", []):
            text = sent.get("text", "")
            slide = sent.get("slide_hint", "")
            visual = sent.get("visual", "")
            md_lines.append(f"**[{slide}]** {text}")
            if visual:
                md_lines.append(f"  _画面: {visual}_")
            md_lines.append("")
        md_lines.append("")
    md_path = os.path.join(config.DRAFT_DIR, "script.md")
    with open(md_path, "w", encoding="utf-8") as f:
        f.write("\n".join(md_lines))

    # Promote topic status
    data = _load_topics()
    topic = _find_topic(data["topics"], slug)
    if topic and topic.get("status") in ("idea", "researched"):
        topic["status"] = "scripted"
        _save_topics(data)

    print(_c(f"✓ 已生成脚本: {md_path}", Color.GREEN))
    print(f"  Total sentences: {len(sentences)}")
    est = script_data.get("estimated_duration_sec", 0)
    print(f"  Estimated duration: {est}s (~{est/60:.1f} min)")
    print()
    print(f"建议：")
    print(f"  1. 人工 review {md_path}（10-15 分钟）")
    print(f"  2. 编辑 {json_path} 修字句（注意保持 JSON 合法）")
    print(f"  3. python main.py concept slides {slug}  # (TODO)")


# ─── Slide design ──────────────────────────────────────────────

# Grouping rules:
#   - section change → new slide
#   - slide_hint change within section → new slide
#   - FlowSlide is always per-sentence (each step gets its own slide)
#   - Everything else: consecutive same hint = 1 slide

PER_SENTENCE_TYPES = {"FlowSlide"}

CHINESE_NUM = {"一": 1, "二": 2, "三": 3, "四": 4, "五": 5,
               "六": 6, "七": 7, "八": 8, "九": 9, "十": 10}


def _extract_step_number(text: str):
    """Find '第N步' pattern and return N. None if not found."""
    import re
    m = re.search(r"第([一二三四五六七八九十]+)步", text)
    if not m:
        return None
    return CHINESE_NUM.get(m.group(1))


def _infer_mascot_pose(text: str, visual: str) -> str:
    """Pick a Mascot pose based on hints in the sentence/visual."""
    haystack = (text + " " + visual).lower()
    if "灯泡" in haystack or "lightbulb" in haystack or "啊哈" in haystack:
        return "lightbulb"
    if "挥手" in haystack or "waving" in haystack or "下集见" in text or "明天见" in text:
        return "waving"
    if "指" in haystack or "pointing" in haystack or "三个问题" in text or "三件事" in text:
        return "pointing"
    if "confident" in haystack or "ok" in haystack or "wink" in haystack:
        return "ok"
    if "惊讶" in haystack or "surprised" in haystack or "卧槽" in haystack:
        return "surprised"
    return "thinking"


def _group_sentences_into_slides(sentences: list) -> list:
    """Apply grouping rules and return list of {section, slide_hint, sentences}."""
    slides = []
    current = None
    for sent in sentences:
        hint = sent.get("slide_hint", "")
        section = sent.get("section", "")
        starts_new = (
            current is None
            or current["section"] != section
            or current["slide_hint"] != hint
            or hint in PER_SENTENCE_TYPES
        )
        if starts_new:
            if current is not None:
                slides.append(current)
            current = {"section": section, "slide_hint": hint, "sentences": [sent]}
        else:
            current["sentences"].append(sent)
    if current is not None:
        slides.append(current)
    return slides


# Per-slide-type props builders
# Each takes (sentences_in_slide, knowledge_bank, slide_index) → props dict.

def _build_hook(sents, kb, idx):
    return {
        "hook_text": sents[-1]["sentence"] if sents else "",
        "difficulty": "Concept",
        "episode": f"EP.{kb.get('concept', '?').upper()} | {kb.get('zh_name', '')}".strip(" |"),
        "code_preview": "",
        "beats": [
            {"text": s["sentence"], "visual": s.get("visual", "")}
            for s in sents
        ],
    }


def _build_scene(sents, kb, idx):
    return {
        "beats": [
            {"text": s["sentence"], "visual": s.get("visual", "")}
            for s in sents
        ],
    }


def _build_analogy(sents, kb, idx):
    candidates = kb.get("analogy_candidates") or []
    chosen = candidates[0] if candidates else {}
    mapping = chosen.get("mapping") or {}
    return {
        "analogy_title": chosen.get("title", ""),
        "description": chosen.get("description", ""),
        "mapping": [{"concept": k, "analogy": v} for k, v in mapping.items()],
        "beats": [
            {"text": s["sentence"], "visual": s.get("visual", "")}
            for s in sents
        ],
    }


def _build_flow(sents, kb, idx):
    s = sents[0]  # per-sentence type
    steps = kb.get("mechanism_steps") or []
    step_num = _extract_step_number(s["sentence"])
    step_data = None
    if step_num and 1 <= step_num <= len(steps):
        step_data = steps[step_num - 1]
    return {
        "step_index": step_num,
        "step_total": len(steps),
        "step_name": step_data.get("name") if step_data else None,
        "step_en": step_data.get("en") if step_data else None,
        "step_description": step_data.get("description") if step_data else None,
        "text": s["sentence"],
        "visual_hint": s.get("visual", ""),
    }


def _build_mechanism(sents, kb, idx):
    return {
        "body": "\n".join(s["sentence"] for s in sents),
        "visual_hint": " · ".join(
            s.get("visual", "") for s in sents if s.get("visual")
        ),
    }


def _build_timeline(sents, kb, idx):
    evolution = kb.get("evolution") or []
    events = []
    for e in evolution:
        events.append({
            "year": e.get("year"),
            "month": e.get("month"),
            "event": e.get("event", ""),
            "significance": e.get("significance", ""),
            "is_birth": e.get("is_birth", False),
            "is_current_frontier": e.get("is_current_frontier", False),
        })
    beats = []
    for s in sents:
        beats.append({
            "text": s["sentence"],
            "highlighted_year": s.get("highlighted_year"),
            "visual": s.get("visual", ""),
        })
    return {"events": events, "beats": beats}


def _build_icon_grid(sents, kb, idx):
    products = (kb.get("real_world_anchors") or {}).get("product_stories") or []
    product_list = []
    for p in products:
        actors = p.get("actors") or []
        name = actors[0] if actors else ""
        if name and name not in product_list:
            product_list.append(name)
    beats = []
    for s in sents:
        beats.append({
            "text": s["sentence"],
            "highlight": s.get("products_highlighted") or [],
            "visual": s.get("visual", ""),
        })
    return {"products": product_list, "beats": beats}


def _build_mascot(sents, kb, idx):
    beats = []
    for s in sents:
        beats.append({
            "text": s["sentence"],
            "pose": _infer_mascot_pose(s["sentence"], s.get("visual", "")),
            "visual": s.get("visual", ""),
        })
    return {"beats": beats}


def _build_summary(sents, kb, idx):
    return {
        "title": kb.get("one_line_definition") or sents[0]["sentence"],
        "lines": [s["sentence"] for s in sents],
        "complexity": None,
    }


def _build_default(sents, kb, idx):
    return {
        "text": "\n".join(s["sentence"] for s in sents),
        "visual_hint": " · ".join(
            s.get("visual", "") for s in sents if s.get("visual")
        ),
    }


PROPS_BUILDERS = {
    "HookSlide": _build_hook,
    "SceneSlide": _build_scene,
    "AnalogySlide": _build_analogy,
    "FlowSlide": _build_flow,
    "MechanismSlide": _build_mechanism,
    "TimelineSlide": _build_timeline,
    "IconGridSlide": _build_icon_grid,
    "MascotSlide": _build_mascot,
    "SummarySlide": _build_summary,
}


def cmd_slides(args: list[str]) -> None:
    """Turn script.json + knowledge bank into slides.json.

    Usage: python main.py concept slides [<slug>]
    If slug omitted, uses current job.
    """
    slug = _resolve_slug_or_current(args, "slides")
    kb_path = os.path.join(KNOWLEDGE_DIR, f"{slug}.yaml")
    if not os.path.exists(kb_path):
        print(_c(f"Error: knowledge bank 不存在 {kb_path}", Color.RED))
        sys.exit(1)
    kb = _load_yaml(kb_path)

    config.set_current_job("concept", slug)
    script_path = os.path.join(config.DRAFT_DIR, "script.json")
    if not os.path.exists(script_path):
        print(_c(f"Error: script.json 不存在 — 先跑 concept script {slug}", Color.RED))
        sys.exit(1)

    import json
    with open(script_path, "r", encoding="utf-8") as f:
        script_data = json.load(f)

    # Flatten all sentences with global index
    sentences = []
    idx = 0
    for sec in script_data.get("sections", []):
        for sent in sec.get("sentences", []):
            sent_full = dict(sent)
            sent_full["section"] = sec.get("section", "")
            sent_full["index"] = idx
            sent_full["sentence"] = sent.get("text", "")
            sentences.append(sent_full)
            idx += 1

    if not sentences:
        print(_c("Error: script 里没有 sentences", Color.RED))
        sys.exit(1)

    # Group into slides
    raw_groups = _group_sentences_into_slides(sentences)

    # Build each slide with full props
    slides = []
    for i, g in enumerate(raw_groups):
        hint = g["slide_hint"]
        builder = PROPS_BUILDERS.get(hint, _build_default)
        sents = g["sentences"]
        first_idx = sents[0]["index"]
        last_idx = sents[-1]["index"]
        slide = {
            "index": i + 1,
            "type": hint or "MechanismSlide",
            "section": g["section"],
            "voice_over_narrative": [first_idx, last_idx],
            "props": builder(sents, kb, i + 1),
        }
        slides.append(slide)

    slides_path = os.path.join(config.DRAFT_DIR, "slides.json")
    with open(slides_path, "w", encoding="utf-8") as f:
        json.dump(slides, f, ensure_ascii=False, indent=2)

    print(_c(f"✓ 已生成: {slides_path}", Color.GREEN))
    print(f"  Total slides: {len(slides)}  |  Total sentences: {len(sentences)}")
    # Distribution stats
    from collections import Counter
    by_type = Counter(s["type"] for s in slides)
    by_section = Counter(s["section"] for s in slides)
    print(f"  By type:    {dict(by_type)}")
    print(f"  By section: {dict(by_section)}")
    print()
    print("建议：")
    print(f"  1. 审稿 {slides_path}（看每个 slide 的 props）")
    print(f"  2. python main.py concept tts        # (TODO)")


# ─── TTS / Timestamps / Render ──────────────────────────────────

def cmd_tts(args: list[str]) -> None:
    """Clean text for TTS and synthesize audio for each slide.

    Usage: python main.py concept tts [<slug>]
    """
    slug = _resolve_slug_or_current(args, "tts")
    config.set_current_job("concept", slug)

    import json
    sentences_path = os.path.join(config.DRAFT_DIR, "sentences.json")
    slides_path = os.path.join(config.DRAFT_DIR, "slides.json")
    if not os.path.exists(sentences_path) or not os.path.exists(slides_path):
        print(_c(f"Error: 缺少 sentences.json 或 slides.json — 先跑 concept slides {slug}",
                Color.RED))
        sys.exit(1)

    with open(sentences_path, "r", encoding="utf-8") as f:
        sentences = json.load(f)
    with open(slides_path, "r", encoding="utf-8") as f:
        slides = json.load(f)

    os.makedirs(config.AUDIO_DIR, exist_ok=True)

    # Clean text (shared TTS cleaner)
    from shared.tts_cleaner import clean_for_tts
    print(_c(f"\n[TTS] 清洗文本中 ({len(sentences)} 句)...", Color.BLUE))
    cleaned = clean_for_tts(sentences)
    cleaned_path = os.path.join(config.DRAFT_DIR, "tts_cleaned.json")
    with open(cleaned_path, "w", encoding="utf-8") as f:
        json.dump(cleaned, f, ensure_ascii=False, indent=2)
    cleaned_map = {item["index"]: item["cleaned_text"] for item in cleaned}

    # Synthesize per-slide audio
    from shared.tts_engine import synthesize_slide_audio
    import glob
    import time as _time

    for old_mp3 in glob.glob(os.path.join(config.AUDIO_DIR, "slide_*.mp3")):
        os.remove(old_mp3)

    print(_c(f"\n[TTS] 合成 {len(slides)} 个 slide 的音频...", Color.BLUE))
    for si, slide in enumerate(slides):
        idx = slide["index"]
        start, end = slide["voice_over_narrative"]
        tts_text = "".join(cleaned_map.get(i, "") for i in range(start, end + 1))
        if not tts_text.strip():
            print(f"  [Slide {idx}] empty, skip")
            continue
        if si > 0:
            _time.sleep(1.5)
        print(f"  [Slide {idx}] {slide['type']:15s} ({len(tts_text)} chars)...")
        synthesize_slide_audio(idx, tts_text, config.AUDIO_DIR)

    print(_c(f"\n✓ 音频已存到 {config.AUDIO_DIR}", Color.GREEN))
    print(f"  Next: python main.py concept timestamps")


def cmd_timestamps(args: list[str]) -> None:
    """Extract per-sentence timestamps from audio using Whisper.

    Usage: python main.py concept timestamps [<slug>]
    """
    slug = _resolve_slug_or_current(args, "timestamps")
    config.set_current_job("concept", slug)

    import json
    sentences_path = os.path.join(config.DRAFT_DIR, "sentences.json")
    slides_path = os.path.join(config.DRAFT_DIR, "slides.json")
    if not os.path.exists(sentences_path) or not os.path.exists(slides_path):
        print(_c(f"Error: 先跑 concept slides + tts", Color.RED))
        sys.exit(1)

    with open(sentences_path) as f:
        sentences = json.load(f)
    with open(slides_path) as f:
        slides = json.load(f)
    sent_map = {s["list_index"]: s["sentence"] for s in sentences}

    from shared.timestamp import get_slide_timestamps
    print(_c(f"\n[Timestamps] Whisper 转写中...", Color.BLUE))
    all_ts = {}
    for slide in slides:
        idx = slide["index"]
        audio_path = os.path.join(config.AUDIO_DIR, f"slide_{idx:03d}.mp3")
        start, end = slide["voice_over_narrative"]
        slide_sents = [sent_map.get(i, "") for i in range(start, end + 1)]
        if not slide_sents or not os.path.exists(audio_path):
            continue
        print(f"  [Slide {idx}] {len(slide_sents)} sentences...")
        ts = get_slide_timestamps(audio_path, slide_sents)
        all_ts[str(idx)] = ts

    ts_path = os.path.join(config.DRAFT_DIR, "timestamps.json")
    with open(ts_path, "w", encoding="utf-8") as f:
        json.dump(all_ts, f, ensure_ascii=False, indent=2)
    print(_c(f"\n✓ Timestamps 已存到 {ts_path}", Color.GREEN))
    print(f"  Next: python main.py concept render")


def cmd_render(args: list[str]) -> None:
    """Build video_data.json and render with Remotion.

    Usage: python main.py concept render [<slug>]
    """
    slug = _resolve_slug_or_current(args, "render")
    config.set_current_job("concept", slug)

    kb_path = os.path.join(KNOWLEDGE_DIR, f"{slug}.yaml")
    kb = _load_yaml(kb_path) if os.path.exists(kb_path) else {}

    import json
    import shutil
    import subprocess

    slides_path = os.path.join(config.DRAFT_DIR, "slides.json")
    sentences_path = os.path.join(config.DRAFT_DIR, "sentences.json")
    if not os.path.exists(slides_path) or not os.path.exists(sentences_path):
        print(_c("Error: 先跑 concept slides + tts", Color.RED))
        sys.exit(1)

    with open(slides_path) as f:
        slides = json.load(f)
    with open(sentences_path) as f:
        sentences = json.load(f)
    sent_map = {s["list_index"]: s["sentence"] for s in sentences}

    # Compute per-slide durationInFrames from audio
    from main import get_audio_duration  # reuse algo helper
    public_dir = os.path.join(config.RENDERING_DIR, "public")
    os.makedirs(public_dir, exist_ok=True)
    for old_mp3 in __import__("glob").glob(os.path.join(public_dir, "slide_*.mp3")):
        os.remove(old_mp3)

    print(_c(f"\n[Render] 计算每个 slide 的时长...", Color.BLUE))
    audio_files = []
    for slide in slides:
        idx = slide["index"]
        audio_path = os.path.join(config.AUDIO_DIR, f"slide_{idx:03d}.mp3")
        if os.path.exists(audio_path):
            dur = get_audio_duration(audio_path)
            slide["durationInFrames"] = int(max(dur, 3.0) * config.VIDEO_FPS) + 15
            filename = f"slide_{idx:03d}.mp3"
            shutil.copy2(audio_path, os.path.join(public_dir, filename))
            audio_files.append(filename)
        else:
            slide["durationInFrames"] = 4 * config.VIDEO_FPS
            print(f"  [Slide {idx}] no audio, default 4s")
        print(f"  [Slide {idx}] {slide['type']:15s} {slide['durationInFrames']} frames"
              f" ({slide['durationInFrames']/config.VIDEO_FPS:.1f}s)")

    # Inject subtitles + timestamps into each slide
    ts_path = os.path.join(config.DRAFT_DIR, "timestamps.json")
    timestamps = {}
    if os.path.exists(ts_path):
        with open(ts_path) as f:
            timestamps = json.load(f)
    for slide in slides:
        start, end = slide["voice_over_narrative"]
        slide["subtitles"] = [sent_map.get(i, "") for i in range(start, end + 1)]
        ts_key = str(slide["index"])
        if ts_key in timestamps:
            slide["sentenceTimestamps"] = timestamps[ts_key]

    # Build video_data.json
    title = kb.get("zh_name") or kb.get("concept") or slug.upper()
    video_data = {
        "title": f"{config.CONCEPT_SERIES_NAME}｜{title}",
        "problem": {
            "id": kb.get("concept", slug.upper()),
            "difficulty": "Concept",
            "tags": [kb.get("category", "ai")],
        },
        "slides": slides,
        "audioFiles": audio_files,
    }
    vd_path = os.path.join(config.DRAFT_DIR, "video_data.json")
    with open(vd_path, "w", encoding="utf-8") as f:
        json.dump(video_data, f, ensure_ascii=False, indent=2)

    props_path = os.path.join(public_dir, "props.json")
    with open(props_path, "w", encoding="utf-8") as f:
        json.dump({"data": video_data}, f, ensure_ascii=False, indent=2)

    total_frames = sum(s["durationInFrames"] for s in slides)
    total_sec = total_frames / config.VIDEO_FPS
    print(f"\n  Total: {total_frames} frames ({total_sec:.0f}s / {total_sec/60:.1f} min)")

    # Render
    os.makedirs(config.VIDEO_DIR, exist_ok=True)
    output_video = os.path.join(config.VIDEO_DIR, f"{slug}.mp4")
    print(_c(f"\n[Render] Remotion 渲染中... → {output_video}", Color.BLUE))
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

    # --- Thumbnail ---
    concept_name = kb.get("concept", slug.upper())
    episode_label = f"EP. {concept_name}"
    script_title = title

    print(_c(f"\n[Thumbnail] 生成封面图...", Color.BLUE))
    thumb_props = {
        "title": script_title,
        "difficulty": "Concept",
        "keyword": concept_name,
        "episode": episode_label,
        "track": "concept",
        "seriesName": config.CONCEPT_SERIES_NAME,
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

    # --- Publish info (title + description + hashtags) ---
    print(_c(f"\n[Publish] 生成发布文案...", Color.BLUE))
    publish_info = _generate_concept_publish_info(kb, script_title)
    publish_path = os.path.join(config.DRAFT_DIR, "publish.json")
    with open(publish_path, "w", encoding="utf-8") as f:
        json.dump(publish_info, f, ensure_ascii=False, indent=2)

    print(f"\n{'=' * 60}")
    print(f"  标题: {publish_info['title']}")
    print(f"  简介: {publish_info['description']}")
    print(f"  标签: {' '.join(publish_info['hashtags'])}")
    print(f"{'=' * 60}")

    # Promote status
    data = _load_topics()
    topic = _find_topic(data["topics"], slug)
    if topic and topic.get("status") in ("scripted", "researched", "idea"):
        topic["status"] = "rendered"
        _save_topics(data)

    print(_c(f"\n✓ 视频已渲: {output_video}", Color.GREEN))
    print(f"  Thumbnail: {thumb_output}")
    print(f"  Publish:   {publish_path}")


def _generate_concept_publish_info(kb: dict, script_title: str) -> dict:
    """Generate video title + description + hashtags for a concept video."""
    import json
    import anthropic

    prompt_path = os.path.join(CONCEPT_DIR, "prompts", "publish_info.md")
    with open(prompt_path, "r", encoding="utf-8") as f:
        system_prompt = f.read()

    concept = kb.get("concept", "")
    zh_name = kb.get("zh_name", "")
    user_msg = f"概念 {concept} ({zh_name}), 脚本标题「{script_title}」"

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

    full_title = f"{config.CONCEPT_SERIES_NAME}｜{script_title}"

    return {
        "title": full_title,
        "description": result.get("description", ""),
        "hashtags": result.get("hashtags", ["#AI", "#编程", "#科普"]),
    }


def _resolve_slug_or_current(args: list[str], cmd_name: str) -> str:
    """Helper: get slug from args[0], or fall back to current job (must be concept track)."""
    if args:
        slug = args[0]
        if not _validate_slug(slug):
            print(_c(f"Error: slug '{slug}' 不合法", Color.RED))
            sys.exit(1)
        return slug
    job = config.get_current_job()
    if job is None or job.get("track") != "concept":
        print(_c(f"Error: 当前没有 concept job。用法: python main.py concept {cmd_name} <slug>",
                Color.RED))
        sys.exit(1)
    return job["slug"]


def cmd_all(args: list[str]) -> None:
    """Run the full pipeline end-to-end.

    Usage: python main.py concept all <slug>
           # Equivalent to:
           #   concept research <slug>  (if knowledge bank missing)
           #   concept script <slug>
           #   concept slides
           #   concept tts
           #   concept timestamps
           #   concept render
    """
    if not args:
        print(_c("Error: 缺少 slug。用法: python main.py concept all <slug>", Color.RED))
        sys.exit(1)
    slug = args[0]
    if not _validate_slug(slug):
        print(_c(f"Error: slug '{slug}' 不合法", Color.RED))
        sys.exit(1)

    kb_path = os.path.join(KNOWLEDGE_DIR, f"{slug}.yaml")
    if not os.path.exists(kb_path):
        print(_c(f"[1/6] Knowledge bank 不存在，先 research…", Color.BLUE))
        cmd_research([slug])
    else:
        print(_c(f"[1/6] Knowledge bank 已存在，跳过 research", Color.GRAY))

    script_path = os.path.join(config.OUTPUT_DIR, "concept", slug, "draft", "script.json")
    if os.path.exists(script_path):
        ans = input(f"  script.json 已存在，重跑？[y/N] ").strip().lower()
        if ans == "y":
            cmd_script([slug])
    else:
        cmd_script([slug])

    cmd_slides([slug])
    cmd_tts([slug])
    cmd_timestamps([slug])
    cmd_render([slug])


def cmd_evaluate(args: list[str]) -> None:
    """Quick viability check on a candidate title (no files written).

    Usage: python main.py concept evaluate "<title>"
    """
    if not args:
        print(_c("Error: 缺少题目", Color.RED))
        sys.exit(1)

    title = args[0]
    print(_c(f"\n[Evaluate] 正在评估 '{title}'...", Color.BLUE))

    try:
        import anthropic
    except ImportError:
        print(_c("Error: anthropic 包未安装", Color.RED))
        sys.exit(1)

    if not config.ANTHROPIC_API_KEY:
        print(_c("Error: 缺少 ANTHROPIC_API_KEY", Color.RED))
        sys.exit(1)

    system_prompt = (
        "你是拉小米频道的内容策划。给一个候选题材，快速评估它是否适合做"
        "5-7 分钟的概念视频。从三个维度打分（0-10）：\n"
        "1. real_world_anchor_score: 有没有具体可引用的真实公司/产品/数字？\n"
        "2. analogy_score: 能不能找到非程序员也能秒懂的生活类比？\n"
        "3. virality_score: 完播率潜力（话题热度 + 反差感 + 受众宽度）\n\n"
        "对每个维度给分 + 一句话理由。然后给一个 30-50 字的样例 hook，"
        "证明它能做。最后用一句话决断：[推荐] / [可拍但弱] / [不建议]。\n\n"
        "格式：\n"
        "===\n"
        "题材：<title>\n\n"
        "锚点分：X/10 — <理由>\n"
        "类比分：X/10 — <理由>\n"
        "传播分：X/10 — <理由>\n\n"
        "样例 Hook：<30-50字>\n\n"
        "结论：[推荐|可拍但弱|不建议] — <一句总评>\n"
        "==="
    )

    client = anthropic.Anthropic(api_key=config.ANTHROPIC_API_KEY)
    message = client.messages.create(
        model=config.TTS_CLEAN_MODEL,  # use cheap model — this is just a viability check
        max_tokens=800,
        system=system_prompt,
        messages=[{"role": "user", "content": title}],
    )
    print()
    print(message.content[0].text.strip())


# ─── Help text ──────────────────────────────────────────────────

HELP = """
拉小米 · Concept 题材工作流

题材池管理:
  python main.py concept list
  python main.py concept add "<题目>" [--slug SLUG] [--priority high]
  python main.py concept evaluate "<题目>"            # 快速可行性检查（不写文件）

Knowledge bank 制作:
  python main.py concept new <slug>                   # 空白模板
  python main.py concept research <slug>              # Claude 生成知识库
  python main.py concept research "<完整题目>"          # 同时 add + research

脚本 + slide 设计:
  python main.py concept script <slug>                # 用 knowledge bank 写 9 段式脚本
  python main.py concept slides [<slug>]              # script.json → slides.json

合成 + 渲染（slug 都可省略，用当前 job）:
  python main.py concept tts [<slug>]                 # 清洗 + 合成每个 slide 的音频
  python main.py concept timestamps [<slug>]          # Whisper 提取句子时间戳
  python main.py concept render [<slug>]              # 构造 video_data + Remotion 渲染

一键端到端:
  python main.py concept all <slug>                   # research → script → slides → tts → timestamps → render
"""


# ─── Entry point ────────────────────────────────────────────────

COMMANDS = {
    "list": cmd_list,
    "add": cmd_add,
    "new": cmd_new,
    "research": cmd_research,
    "script": cmd_script,
    "slides": cmd_slides,
    "tts": cmd_tts,
    "timestamps": cmd_timestamps,
    "render": cmd_render,
    "all": cmd_all,
    "evaluate": cmd_evaluate,
}


def dispatch(argv: list[str]) -> None:
    """Called from main.py with everything after `concept` in argv.

    Example: `python main.py concept add "RAG"` → argv = ["add", "RAG"]
    """
    if not argv:
        print(HELP)
        return
    cmd = argv[0]
    handler = COMMANDS.get(cmd)
    if not handler:
        print(_c(f"Unknown subcommand: concept {cmd}", Color.RED))
        print(HELP)
        sys.exit(1)
    handler(argv[1:])
