"""TTS audio synthesis using Bailian MiniMax, Fish Audio, or Edge TTS."""

import os
import json
import time
import http.client
import urllib.request
import urllib.error
import config

MAX_TTS_RETRIES = 3
MIN_AUDIO_SIZE = 1000

DASHSCOPE_ENDPOINT = "https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation"


def synthesize_slide_audio(slide_index: int, text: str, output_dir: str) -> str:
    """Synthesize audio for a single slide. Returns path to .mp3 file."""
    output_path = os.path.join(output_dir, f"slide_{slide_index:03d}.mp3")
    _dispatch_tts(text, output_path)

    if not os.path.exists(output_path) or os.path.getsize(output_path) < MIN_AUDIO_SIZE:
        raise RuntimeError(f"TTS failed for slide {slide_index}: output file missing or too small")

    return output_path


def synthesize_intro_audio(text: str, output_path: str):
    """Synthesize the series intro voiceover."""
    _dispatch_tts(text, output_path)

    if not os.path.exists(output_path) or os.path.getsize(output_path) < MIN_AUDIO_SIZE:
        raise RuntimeError(f"TTS failed for intro audio")


def _dispatch_tts(text: str, output_path: str):
    """Route to the configured TTS engine."""
    engine = config.TTS_ENGINE
    if engine == "minimax" or engine == "bailian":
        _bailian_minimax_tts(text, output_path)
    elif engine == "fish_audio":
        _fish_audio_tts(text, output_path)
    else:
        _edge_tts(text, output_path)


# ─── Bailian MiniMax ───────────────────────────────────────────

def _bailian_minimax_tts(text: str, output_path: str):
    """Generate audio using Bailian MiniMax TTS with retry."""
    api_key = config.DASHSCOPE_API_KEY
    voice_id = config.MINIMAX_VOICE_ID

    if not api_key:
        raise RuntimeError("DASHSCOPE_API_KEY not set in .env")
    if not voice_id:
        raise RuntimeError("MINIMAX_VOICE_ID not set in .env (run tools/clone_voice.py first)")

    payload = json.dumps({
        "model": "MiniMax/speech-2.8-hd",
        "input": {
            "text": text,
            "voice_setting": {
                "voice_id": voice_id,
                "speed": config.MINIMAX_SPEED,
                "vol": 1.0,
                "pitch": 0,
            },
            "audio_setting": {
                "sample_rate": 32000,
                "bitrate": 128000,
                "format": "mp3",
                "channel": 1,
            },
            "language_boost": "Chinese",
        },
    }).encode("utf-8")

    for attempt in range(1, MAX_TTS_RETRIES + 1):
        try:
            req = urllib.request.Request(
                DASHSCOPE_ENDPOINT,
                data=payload,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json; charset=utf-8",
                },
            )

            with urllib.request.urlopen(req, timeout=120) as resp:
                result = json.loads(resp.read().decode("utf-8"))

            # Check API-level error
            base_resp = result.get("output", {}).get("base_resp", {})
            if base_resp.get("status_code", 0) != 0:
                raise RuntimeError(f"MiniMax API error: {base_resp.get('status_msg', 'unknown')}")

            # Extract audio - hex in output.data.audio or URL in output.demo_audio
            output = result.get("output", {})
            audio_hex = (
                output.get("data", {}).get("audio", "")
                or output.get("audio", "")
                or result.get("data", {}).get("audio", "")
            )
            audio_url = output.get("demo_audio", "")

            if audio_hex:
                audio_bytes = bytes.fromhex(audio_hex)
                with open(output_path, "wb") as f:
                    f.write(audio_bytes)
                return

            if audio_url:
                audio_req = urllib.request.Request(audio_url)
                with urllib.request.urlopen(audio_req, timeout=60) as audio_resp:
                    data = audio_resp.read()
                if len(data) < MIN_AUDIO_SIZE:
                    raise RuntimeError(f"Downloaded audio too small: {len(data)} bytes")
                with open(output_path, "wb") as f:
                    f.write(data)
                return

            raise RuntimeError(f"No audio in response: {json.dumps(result, ensure_ascii=False)[:300]}")

        except (urllib.error.URLError, urllib.error.HTTPError, http.client.IncompleteRead, RuntimeError, TimeoutError, OSError) as e:
            print(f"    Attempt {attempt}/{MAX_TTS_RETRIES} failed: {e}")
            if attempt < MAX_TTS_RETRIES:
                time.sleep(3 * attempt)

    raise RuntimeError(f"Bailian MiniMax TTS failed after {MAX_TTS_RETRIES} attempts")


# ─── Fish Audio ────────────────────────────────────────────────

def _fish_audio_tts(text: str, output_path: str):
    """Generate audio using Fish Audio API with retry."""
    payload = json.dumps({
        "text": text,
        "reference_id": config.FISH_AUDIO_VOICE_ID,
        "format": "mp3",
    }).encode("utf-8")

    for attempt in range(1, MAX_TTS_RETRIES + 1):
        try:
            req = urllib.request.Request(
                "https://api.fish.audio/v1/tts",
                data=payload,
                headers={
                    "Authorization": f"Bearer {config.FISH_AUDIO_API_KEY}",
                    "Content-Type": "application/json",
                },
            )

            with urllib.request.urlopen(req, timeout=120) as resp:
                data = resp.read()

            if len(data) < MIN_AUDIO_SIZE:
                raise RuntimeError(f"Fish Audio returned only {len(data)} bytes")

            with open(output_path, "wb") as f:
                f.write(data)
            return

        except (urllib.error.URLError, urllib.error.HTTPError, RuntimeError, TimeoutError, OSError) as e:
            print(f"    Attempt {attempt}/{MAX_TTS_RETRIES} failed: {e}")
            if attempt < MAX_TTS_RETRIES:
                time.sleep(2 * attempt)

    raise RuntimeError(f"Fish Audio TTS failed after {MAX_TTS_RETRIES} attempts")


# ─── Edge TTS (free fallback) ─────────────────────────────────

def _edge_tts(text: str, output_path: str):
    """Generate audio using Edge TTS (free fallback)."""
    import edge_tts
    import asyncio

    async def _run():
        communicate = edge_tts.Communicate(text, "zh-CN-YunxiNeural")
        await communicate.save(output_path)

    asyncio.run(_run())
