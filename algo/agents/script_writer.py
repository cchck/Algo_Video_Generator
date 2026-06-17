"""Generate algorithm explanation scripts using Claude."""

import os
import re
import anthropic
import config


def load_prompt() -> str:
    path = os.path.join(config.PROJECT_ROOT, "algo", "prompts", "script_writer.md")
    with open(path, "r", encoding="utf-8") as f:
        return f.read()


def generate_script(problem: dict) -> dict:
    """
    Takes a problem dict and generates a spoken script.
    Returns {"title": str, "body": str, "full_text": str}.
    """
    client = anthropic.Anthropic(api_key=config.ANTHROPIC_API_KEY)
    system_prompt = load_prompt()

    user_content = (
        f"请根据以下算法题，写一篇约{config.TARGET_SCRIPT_CHARS}字的视频旁白文案。\n\n"
        f"题号：{problem['id']}\n"
        f"题目：{problem['title']}\n"
        f"难度：{problem['difficulty']}\n"
        f"分类标签：{', '.join(problem['tags'])}\n\n"
        f"题目描述：\n{problem['description']}\n\n"
        f"Python 代码模板：\n```python\n{problem['code_template']}\n```"
    )

    message = client.messages.create(
        model=config.SCRIPT_MODEL,
        max_tokens=8192,
        system=system_prompt,
        messages=[{"role": "user", "content": user_content}],
    )

    full_text = message.content[0].text.strip()

    lines = full_text.split("\n", 1)
    title = lines[0].strip()
    body = lines[1].strip() if len(lines) > 1 else ""

    body = _filter_banned_phrases(body)
    full_text = title + "\n" + body

    return {"title": title, "body": body, "full_text": full_text}


def split_sentences(text: str) -> list[dict]:
    """Split script body into indexed sentences.
    Handles both punctuation-based splitting and newline paragraphs.
    """
    paragraphs = text.split("\n")
    sentences = []
    idx = 0
    for para in paragraphs:
        para = para.strip()
        if not para:
            continue
        parts = re.split(r"(?<=[。？！])", para)
        for s in parts:
            s = s.strip()
            if s:
                sentences.append({"list_index": idx, "sentence": s})
                idx += 1
    return sentences


def _filter_banned_phrases(text: str) -> str:
    banned_path = os.path.join(config.PROJECT_ROOT, "banned_phrases.txt")
    if not os.path.exists(banned_path):
        return text

    with open(banned_path, "r", encoding="utf-8") as f:
        banned = [line.strip() for line in f if line.strip()]

    raw_sentences = re.split(r"(?<=[。？！])", text)
    filtered = []
    removed = 0
    for s in raw_sentences:
        if any(phrase in s for phrase in banned):
            removed += 1
            continue
        filtered.append(s)

    if removed > 0:
        print(f"  [Script] Removed {removed} sentences with banned phrases")
    return "".join(filtered)
