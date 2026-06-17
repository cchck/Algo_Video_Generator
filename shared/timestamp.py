"""
Whisper-based sentence timestamp extraction.

For each slide audio, runs faster-whisper to get word-level timestamps,
then aligns them back to the original sentences.
"""

import os
import re
from difflib import SequenceMatcher

_model = None


def _get_model():
    global _model
    if _model is None:
        print("    Loading Whisper model (small)...")
        from faster_whisper import WhisperModel
        _model = WhisperModel("small", device="cpu", compute_type="int8")
        print("    Model loaded.")
    return _model


def transcribe_audio(audio_path: str) -> list[dict]:
    """Run whisper on an audio file, return list of segments with timestamps."""
    model = _get_model()
    segments, _ = model.transcribe(
        audio_path,
        language="zh",
        word_timestamps=True,
        vad_filter=True,
    )
    result = []
    for seg in segments:
        result.append({
            "start": seg.start,
            "end": seg.end,
            "text": seg.text.strip(),
        })
    return result


def _normalize(text: str) -> str:
    return re.sub(r"\s+", "", text)


def align_sentences(sentences: list[str], whisper_segments: list[dict]) -> list[dict]:
    """
    Align original sentences to whisper segments by greedy text matching.
    Returns list of {sentence, start, end} for each input sentence.
    """
    full_whisper = "".join(_normalize(s["text"]) for s in whisper_segments)

    seg_char_times: list[tuple[float, float]] = []
    for seg in whisper_segments:
        n = len(_normalize(seg["text"]))
        if n == 0:
            continue
        dur = seg["end"] - seg["start"]
        for i in range(n):
            t = seg["start"] + dur * i / n
            t_end = seg["start"] + dur * (i + 1) / n
            seg_char_times.append((t, t_end))

    if not seg_char_times:
        total_dur = whisper_segments[-1]["end"] if whisper_segments else 0.0
        return _distribute_evenly(sentences, 0.0, total_dur)

    audio_end = seg_char_times[-1][1]
    results = []
    cursor = 0

    for sent_i, sent in enumerate(sentences):
        norm = _normalize(sent)
        if not norm:
            results.append({"sentence": sent, "start": 0.0, "end": 0.0})
            continue

        best_pos = full_whisper.find(norm, cursor)
        if best_pos == -1:
            best_score = 0
            best_pos = cursor
            search_end = min(cursor + len(norm) * 3, len(full_whisper))
            for pos in range(cursor, search_end):
                window = full_whisper[pos : pos + len(norm)]
                score = SequenceMatcher(None, norm, window).ratio()
                if score > best_score:
                    best_score = score
                    best_pos = pos

            if best_score < 0.3:
                remaining = sentences[sent_i:]
                last_end = results[-1]["end"] if results else 0.0
                fallback = _distribute_evenly(remaining, last_end, audio_end)
                results.extend(fallback)
                return results

        start_idx = min(best_pos, len(seg_char_times) - 1)
        end_idx = min(best_pos + len(norm) - 1, len(seg_char_times) - 1)

        if start_idx < len(seg_char_times) and end_idx < len(seg_char_times):
            start_t = seg_char_times[start_idx][0]
            end_t = seg_char_times[end_idx][1]
        else:
            start_t = 0.0
            end_t = 0.0

        results.append({"sentence": sent, "start": round(start_t, 3), "end": round(end_t, 3)})
        cursor = best_pos + len(norm)

    return results


def _distribute_evenly(
    sentences: list[str], start_t: float, end_t: float
) -> list[dict]:
    """Distribute sentences evenly across [start_t, end_t] by character length."""
    total_chars = sum(max(len(_normalize(s)), 1) for s in sentences)
    span = end_t - start_t
    results = []
    t = start_t
    for sent in sentences:
        n = max(len(_normalize(sent)), 1)
        dur = span * n / total_chars
        results.append({
            "sentence": sent,
            "start": round(t, 3),
            "end": round(t + dur, 3),
        })
        t += dur
    return results


def get_slide_timestamps(
    audio_path: str, sentences: list[str]
) -> list[dict]:
    """
    Main entry: transcribe audio, align to sentences, return timestamps.
    """
    if not os.path.exists(audio_path):
        return [{"sentence": s, "start": 0.0, "end": 0.0} for s in sentences]

    segments = transcribe_audio(audio_path)
    if not segments:
        return [{"sentence": s, "start": 0.0, "end": 0.0} for s in sentences]

    return align_sentences(sentences, segments)
