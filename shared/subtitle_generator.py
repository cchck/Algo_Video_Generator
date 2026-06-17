"""Generate and burn subtitles using faster-whisper and ffmpeg."""

import os
import subprocess
import config


def generate_srt(audio_path: str, output_path: str) -> str:
    """Generate SRT subtitles from audio using faster-whisper."""
    from faster_whisper import WhisperModel

    model = WhisperModel("medium", device="cpu", compute_type="int8")
    segments, _ = model.transcribe(
        audio_path,
        language="zh",
        word_timestamps=True,
        vad_filter=True,
    )

    with open(output_path, "w", encoding="utf-8") as f:
        for i, seg in enumerate(segments, 1):
            start = _format_time(seg.start)
            end = _format_time(seg.end)
            f.write(f"{i}\n{start} --> {end}\n{seg.text.strip()}\n\n")

    print(f"  [Subtitle] Generated: {output_path}")
    return output_path


def burn_subtitles(video_path: str, srt_path: str, output_path: str) -> str:
    """Burn SRT subtitles into video using ffmpeg."""
    srt_escaped = srt_path.replace("'", "'\\''").replace(":", "\\:")

    subtitle_filter = (
        f"subtitles='{srt_escaped}':force_style='"
        f"FontName=Noto Sans SC,"
        f"FontSize=22,"
        f"PrimaryColour=&H00F0D080,"  # golden color (ABGR)
        f"OutlineColour=&H80000000,"
        f"BorderStyle=3,"
        f"Outline=1,"
        f"Shadow=0,"
        f"MarginV=60,"
        f"Alignment=2"
        f"'"
    )

    cmd = [
        "ffmpeg", "-y",
        "-i", video_path,
        "-vf", subtitle_filter,
        "-c:v", "libx264", "-preset", "fast", "-crf", "20",
        "-c:a", "copy",
        output_path,
    ]
    subprocess.run(cmd, capture_output=True, check=True)
    print(f"  [Subtitle] Burned: {output_path}")
    return output_path


def _format_time(seconds: float) -> str:
    h = int(seconds // 3600)
    m = int((seconds % 3600) // 60)
    s = int(seconds % 60)
    ms = int((seconds % 1) * 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"
