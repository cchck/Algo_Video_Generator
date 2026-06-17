"""Clean script sentences for TTS synthesis using Claude."""

import os
import json
import re
import anthropic
import config


def load_prompt() -> str:
    path = os.path.join(config.PROJECT_ROOT, "shared", "prompts", "tts_cleaner.md")
    with open(path, "r", encoding="utf-8") as f:
        return f.read()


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


def _try_parse_json(raw: str):
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        fixed = re.sub(r',\s*([}\]])', r'\1', raw)
        fixed = fixed.replace('“', '"').replace('”', '"')
        return json.loads(fixed)


BATCH_SIZE = 40  # sentences per API call to stay within max_tokens


def _clean_batch(client, system_prompt: str, batch: list[dict]) -> list[dict]:
    """Clean a single batch of sentences. Retries up to MAX_RETRIES."""
    user_content = (
        "请清洗以下句子，使其适合 TTS 语音合成引擎朗读：\n\n"
        f"```json\n{json.dumps(batch, ensure_ascii=False, indent=2)}\n```"
    )

    for attempt in range(1, config.MAX_RETRIES + 1):
        try:
            message = client.messages.create(
                model=config.TTS_CLEAN_MODEL,
                max_tokens=4096,
                system=system_prompt,
                messages=[{"role": "user", "content": user_content}],
            )

            raw_text = message.content[0].text.strip()
            raw_text = _extract_json(raw_text)
            result = _try_parse_json(raw_text)

            if not isinstance(result, list):
                raise ValueError("Expected JSON array")
            return result

        except (json.JSONDecodeError, ValueError) as e:
            print(f"  [TTS Clean] Batch attempt {attempt}/{config.MAX_RETRIES} failed: {e}")
            if attempt >= config.MAX_RETRIES:
                print("  [TTS Clean] Falling back to raw sentences for this batch")
                return [
                    {"index": s["list_index"], "cleaned_text": s["sentence"]}
                    for s in batch
                ]

    return []  # unreachable, but keeps type checker happy


def clean_for_tts(sentences: list[dict]) -> list[dict]:
    """
    Takes indexed sentence list and returns TTS-cleaned versions.
    Returns [{"index": 0, "cleaned_text": "..."}, ...]
    Splits into batches to avoid max_tokens truncation.
    """
    client = anthropic.Anthropic(api_key=config.ANTHROPIC_API_KEY)
    system_prompt = load_prompt()

    all_results = []
    for i in range(0, len(sentences), BATCH_SIZE):
        batch = sentences[i : i + BATCH_SIZE]
        batch_num = i // BATCH_SIZE + 1
        total_batches = (len(sentences) + BATCH_SIZE - 1) // BATCH_SIZE
        if total_batches > 1:
            print(f"  [TTS Clean] Batch {batch_num}/{total_batches} ({len(batch)} sentences)")
        result = _clean_batch(client, system_prompt, batch)

        # Claude may renumber indices within a batch (start from 0). Force-remap
        # to the global list_index from the original batch order so we don't
        # get index collisions when batches concatenate.
        for j, item in enumerate(result):
            if j < len(batch):
                item["index"] = batch[j]["list_index"]
        all_results.extend(result)

    return all_results
