#!/usr/bin/env python3
"""Generate sound effects for the algorithm video series."""
import wave
import struct
import math
import random
import os
import subprocess

SAMPLE_RATE = 44100
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_DIR = os.path.join(SCRIPT_DIR, "..", "rendering", "public", "sfx")


def write_wav(filename, samples):
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    filepath = os.path.join(OUTPUT_DIR, filename)
    with wave.open(filepath, "w") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(SAMPLE_RATE)
        for s in samples:
            s = max(-1.0, min(1.0, s))
            f.writeframes(struct.pack("<h", int(s * 32767)))
    print(f"  {filename}: {len(samples)/SAMPLE_RATE:.2f}s")
    return filepath


def wav_to_mp3(wav_path):
    mp3_path = wav_path.replace(".wav", ".mp3")
    try:
        subprocess.run(
            ["ffmpeg", "-y", "-i", wav_path, "-b:a", "128k", "-ar", "44100", mp3_path],
            capture_output=True,
            check=True,
        )
        os.remove(wav_path)
        return mp3_path
    except (FileNotFoundError, subprocess.CalledProcessError):
        return wav_path


def _keystroke(rng, duration=0.04, volume=1.0):
    n = int(SAMPLE_RATE * duration)
    samples = []
    for i in range(n):
        t = i / SAMPLE_RATE
        envelope = math.exp(-t * 70) * volume
        noise = rng.uniform(-1, 1)
        tone = math.sin(2 * math.pi * 1400 * t) * 0.25
        samples.append((noise * 0.7 + tone) * envelope)
    return samples


def generate_typing(duration=12.0):
    rng = random.Random(42)
    total = int(SAMPLE_RATE * duration)
    track = [0.0] * total
    pos = 0
    while pos < total:
        vol = rng.uniform(0.25, 0.6)
        dur = rng.uniform(0.03, 0.05)
        stroke = _keystroke(rng, dur, vol)
        for j, s in enumerate(stroke):
            if pos + j < total:
                track[pos + j] += s
        interval = rng.uniform(0.06, 0.13)
        if rng.random() < 0.08:
            interval += rng.uniform(0.2, 0.6)
        pos += int(SAMPLE_RATE * interval)
    peak = max(abs(s) for s in track) or 1
    return [s / peak * 0.45 for s in track]


def generate_transition(duration=0.28):
    rng = random.Random(99)
    n = int(SAMPLE_RATE * duration)
    samples = []
    for i in range(n):
        t = i / SAMPLE_RATE
        p = t / duration
        envelope = math.sin(math.pi * p) * 0.35
        freq = 300 + p * 1200
        noise = rng.uniform(-1, 1)
        val = noise * math.sin(2 * math.pi * freq * t * 0.08) * envelope
        samples.append(val)
    return samples


def generate_pop(duration=0.12):
    n = int(SAMPLE_RATE * duration)
    samples = []
    rng = random.Random(77)
    for i in range(n):
        t = i / SAMPLE_RATE
        envelope = math.exp(-t * 30) * 0.55
        tone = math.sin(2 * math.pi * 700 * t)
        noise = rng.uniform(-1, 1) * 0.15
        samples.append((tone + noise) * envelope)
    return samples


def generate_insight(duration=0.65):
    n = int(SAMPLE_RATE * duration)
    freqs = [523.25, 659.25, 783.99]  # C5, E5, G5 chord
    samples = []
    for i in range(n):
        t = i / SAMPLE_RATE
        envelope = math.exp(-t * 3.5) * 0.45
        val = 0
        for f in freqs:
            val += math.sin(2 * math.pi * f * t)
            val += math.sin(2 * math.pi * f * 2 * t) * 0.15  # harmonic
        samples.append(val / len(freqs) * envelope)
    return samples


def generate_success(duration=1.2):
    notes = [
        (523.25, 0.0),   # C5
        (659.25, 0.2),   # E5
        (783.99, 0.4),   # G5
        (1046.5, 0.6),   # C6
    ]
    n = int(SAMPLE_RATE * duration)
    track = [0.0] * n
    for freq, start in notes:
        start_sample = int(start * SAMPLE_RATE)
        note_len = int(0.5 * SAMPLE_RATE)
        for i in range(note_len):
            if start_sample + i >= n:
                break
            t = i / SAMPLE_RATE
            envelope = math.exp(-t * 4) * 0.4
            val = math.sin(2 * math.pi * freq * t)
            val += math.sin(2 * math.pi * freq * 2 * t) * 0.2
            val += math.sin(2 * math.pi * freq * 3 * t) * 0.08
            track[start_sample + i] += val * envelope
    peak = max(abs(s) for s in track) or 1
    return [s / peak * 0.5 for s in track]


def generate_cta_ding(duration=0.4):
    n = int(SAMPLE_RATE * duration)
    samples = []
    freq = 1318.5  # E6
    for i in range(n):
        t = i / SAMPLE_RATE
        envelope = math.exp(-t * 6) * 0.4
        val = math.sin(2 * math.pi * freq * t)
        val += math.sin(2 * math.pi * freq * 1.5 * t) * 0.3
        samples.append(val * envelope)
    return samples


if __name__ == "__main__":
    print("Generating sound effects...")
    files = []
    files.append(write_wav("transition.wav", generate_transition()))
    files.append(write_wav("typing.wav", generate_typing()))
    files.append(write_wav("pop.wav", generate_pop()))
    files.append(write_wav("insight.wav", generate_insight()))
    files.append(write_wav("success.wav", generate_success()))
    files.append(write_wav("cta_ding.wav", generate_cta_ding()))

    print("\nConverting to mp3...")
    for f in files:
        result = wav_to_mp3(f)
        ext = os.path.splitext(result)[1]
        print(f"  {os.path.basename(result)} ({ext})")

    print("\nDone!")
