"""
Voice cloning via Alibaba Cloud Bailian (MiniMax).

Usage:
  python tools/clone_voice.py /path/to/recording.m4a
  python tools/clone_voice.py /path/to/recording.m4a --voice-id my-custom-voice
  python tools/clone_voice.py /path/to/recording.m4a --text "自定义试听文本"
"""

import os
import sys
import json
import base64
import argparse
import requests

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

API_KEY = os.getenv("DASHSCOPE_API_KEY", "")
ENDPOINT = "https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation"
DEFAULT_MODEL = "MiniMax/speech-2.8-hd"
DEFAULT_TEXT = "欢迎来到拉小米带你学算法，每天5分钟，手撕一道大厂面试题。这道题，面试出现频率极高，但大多数人第一反应都是错的。"


def upload_to_dashscope(filepath: str) -> str:
    """Upload a file to DashScope and return the file URL."""
    url = "https://dashscope.aliyuncs.com/api/v1/files"
    headers = {"Authorization": f"Bearer {API_KEY}"}

    filename = os.path.basename(filepath)
    with open(filepath, "rb") as f:
        files = {"file": (filename, f)}
        data = {"purpose": "file-extract"}
        resp = requests.post(url, headers=headers, files=files, data=data)

    if resp.status_code == 200:
        result = resp.json()
        file_id = result.get("id") or result.get("file_id")
        if file_id:
            print(f"  Uploaded: file_id={file_id}")
            return file_id

    print(f"  Upload response: {resp.status_code} {resp.text[:300]}")
    return ""


def clone_voice(audio_path: str, voice_id: str, preview_text: str):
    """Clone a voice and generate a preview audio."""
    if not API_KEY:
        print("Error: DASHSCOPE_API_KEY not set in .env")
        sys.exit(1)

    if not os.path.exists(audio_path):
        print(f"Error: File not found: {audio_path}")
        sys.exit(1)

    file_size = os.path.getsize(audio_path)
    print(f"\n[Voice Clone]")
    print(f"  Audio: {audio_path} ({file_size / 1024:.0f} KB)")
    print(f"  Voice ID: {voice_id}")
    print(f"  Model: {DEFAULT_MODEL}")

    # Try direct URL approach with base64 data URI
    print(f"\n[Step 1] Encoding audio...")
    with open(audio_path, "rb") as f:
        audio_data = f.read()

    ext = os.path.splitext(audio_path)[1].lower().lstrip(".")
    mime_map = {"m4a": "audio/mp4", "mp3": "audio/mpeg", "wav": "audio/wav"}
    mime = mime_map.get(ext, f"audio/{ext}")

    audio_b64 = base64.b64encode(audio_data).decode()
    data_uri = f"data:{mime};base64,{audio_b64}"

    print(f"[Step 2] Calling voice clone API...")
    headers = {
        "Authorization": f"Bearer {API_KEY}",
        "Content-Type": "application/json; charset=utf-8",
    }

    payload = {
        "model": DEFAULT_MODEL,
        "input": {
            "action": "voice_clone",
            "voice_id": voice_id,
            "audio_url": data_uri,
            "text": preview_text,
        },
    }

    resp = requests.post(ENDPOINT, headers=headers, json=payload, timeout=120)

    if resp.status_code != 200:
        print(f"  Error {resp.status_code}: {resp.text[:500]}")

        # Fallback: try file upload approach
        print(f"\n[Step 2b] Trying file upload approach...")
        file_id = upload_to_dashscope(audio_path)
        if file_id:
            payload["input"]["audio_url"] = f"fileid://{file_id}"
            resp = requests.post(ENDPOINT, headers=headers, json=payload, timeout=120)
            if resp.status_code != 200:
                print(f"  Error {resp.status_code}: {resp.text[:500]}")
                sys.exit(1)
        else:
            sys.exit(1)

    result = resp.json()

    # Check for errors
    base_resp = result.get("base_resp", {})
    if base_resp.get("status_code", 0) != 0:
        print(f"  API Error: {base_resp.get('status_msg', 'unknown')}")
        print(f"  Full response: {json.dumps(result, ensure_ascii=False, indent=2)[:500]}")
        sys.exit(1)

    # Extract audio preview
    output = result.get("output", {})
    audio_hex = output.get("audio") or (result.get("data", {}).get("audio"))

    if audio_hex:
        preview_path = os.path.join(os.path.dirname(audio_path), f"voice_preview_{voice_id}.mp3")
        audio_bytes = bytes.fromhex(audio_hex)
        with open(preview_path, "wb") as f:
            f.write(audio_bytes)
        print(f"\n  Preview saved: {preview_path}")
        print(f"  Listen to it and check if you're happy with the voice.")
    else:
        print(f"\n  Response (no audio found):")
        print(f"  {json.dumps(result, ensure_ascii=False, indent=2)[:800]}")

    print(f"\n  Voice ID: {voice_id}")
    print(f"  Add to .env:  MINIMAX_VOICE_ID={voice_id}")
    print(f"  Then run the full pipeline.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Clone voice via Bailian MiniMax")
    parser.add_argument("audio", help="Path to audio file (m4a/mp3/wav)")
    parser.add_argument("--voice-id", default="laxiaomi-algo", help="Custom voice ID (default: laxiaomi-algo)")
    parser.add_argument("--text", default=DEFAULT_TEXT, help="Preview text for trial synthesis")
    args = parser.parse_args()

    clone_voice(args.audio, args.voice_id, args.text)
