"""Speech analysis for spoken answers.

Transcribes audio locally with faster-whisper (free, no API key) and measures
how the answer sounded: pace, filler words, long pauses, pitch variation and
volume steadiness.
"""

import io
import re
import threading

import numpy as np

from ..config import get_settings

SAMPLE_RATE = 16000
LONG_PAUSE_SEC = 2.0

# Whisper tends to drop filler words. A prompt full of them makes it keep them.
_FILLER_PROMPT = "Umm, uh, so, like, you know, I mean, basically, I was, uh, thinking about it."
_SINGLE_FILLERS = {"um", "umm", "uh", "uhh", "erm", "er", "hmm", "mm", "basically", "actually",
                   "literally"}
_PHRASE_FILLERS = [("you", "know"), ("i", "mean"), ("kind", "of"), ("sort", "of")]

_model = None
_model_lock = threading.Lock()


class SpeechError(Exception):
    pass


def warm_up() -> None:
    """Load the speech model in the background so the first answer isn't slow."""
    threading.Thread(target=_get_model, daemon=True).start()


def _get_model():
    global _model
    with _model_lock:
        if _model is None:
            from faster_whisper import WhisperModel
            _model = WhisperModel(get_settings().whisper_model, device="cpu", compute_type="int8")
        return _model


def decode(audio_bytes: bytes) -> np.ndarray:
    """Decode any browser recording (webm, ogg, mp4, wav) to 16 kHz mono float32."""
    import av

    try:
        chunks = []
        with av.open(io.BytesIO(audio_bytes)) as container:
            resampler = av.AudioResampler(format="s16", layout="mono", rate=SAMPLE_RATE)
            for frame in container.decode(audio=0):
                for out in resampler.resample(frame):
                    chunks.append(out.to_ndarray().reshape(-1))
            for out in resampler.resample(None):  # flush
                chunks.append(out.to_ndarray().reshape(-1))
    except Exception as exc:  # noqa: BLE001  (PyAV raises many error types)
        raise SpeechError("The recording could not be read. Try recording again.") from exc
    if not chunks:
        raise SpeechError("The recording is empty. Try recording again.")
    return np.concatenate(chunks).astype(np.float32) / 32768.0


def transcribe(audio: np.ndarray) -> tuple[str, list[dict]]:
    segments, _ = _get_model().transcribe(
        audio, language="en", word_timestamps=True, initial_prompt=_FILLER_PROMPT,
        condition_on_previous_text=False, beam_size=5,
    )
    words = []
    for seg in segments:
        for w in seg.words or []:
            words.append({"word": w.word.strip(), "start": round(w.start, 2), "end": round(w.end, 2)})
    text = " ".join(w["word"] for w in words).strip()
    return text, words


def _clean(word: str) -> str:
    return re.sub(r"[^a-z']", "", word.lower())


def find_fillers(words: list[dict]) -> list[dict]:
    found, i = [], 0
    cleaned = [_clean(w["word"]) for w in words]
    while i < len(words):
        pair = (cleaned[i], cleaned[i + 1]) if i + 1 < len(words) else None
        if pair in _PHRASE_FILLERS:
            found.append({"word": f"{pair[0]} {pair[1]}", "start": words[i]["start"]})
            i += 2
            continue
        if cleaned[i] in _SINGLE_FILLERS:
            found.append({"word": cleaned[i], "start": words[i]["start"]})
        i += 1
    return found


def find_pauses(words: list[dict]) -> list[dict]:
    pauses = []
    for prev, nxt in zip(words, words[1:]):
        if nxt["start"] - prev["end"] >= LONG_PAUSE_SEC:
            pauses.append({"start": prev["end"], "end": nxt["start"]})
    return pauses


def _frames(audio: np.ndarray, size: int, hop: int) -> np.ndarray:
    if len(audio) < size:
        return np.empty((0, size), dtype=audio.dtype)
    count = 1 + (len(audio) - size) // hop
    idx = np.arange(size)[None, :] + hop * np.arange(count)[:, None]
    return audio[idx]


def pitch_and_volume(audio: np.ndarray) -> dict:
    """Estimate pitch per 40 ms frame by autocorrelation, and loudness per frame."""
    frames = _frames(audio, size=640, hop=320)
    if not len(frames):
        return {"median_hz": None, "variation_semitones": None, "volume_variation_db": None}
    rms = np.sqrt(np.mean(frames ** 2, axis=1)) + 1e-9
    db = 20 * np.log10(rms)
    voiced_mask = db > (np.max(db) - 30)  # ignore near-silent frames

    lo, hi = SAMPLE_RATE // 400, SAMPLE_RATE // 75  # 75-400 Hz covers speaking voices
    pitches = []
    windowed = frames[voiced_mask] * np.hanning(frames.shape[1])
    spectrum = np.fft.rfft(windowed, n=2 * frames.shape[1], axis=1)
    ac = np.fft.irfft(np.abs(spectrum) ** 2, axis=1)[:, : frames.shape[1]]
    for row in ac:
        if row[0] <= 0:
            continue
        lag = lo + int(np.argmax(row[lo:hi]))
        if row[lag] / row[0] > 0.35:  # clearly periodic, so a voiced sound
            pitches.append(SAMPLE_RATE / lag)

    result = {"median_hz": None, "variation_semitones": None,
              "volume_variation_db": round(float(np.std(db[voiced_mask])), 1) if voiced_mask.any() else None}
    if len(pitches) >= 20:
        p = np.array(pitches)
        median = float(np.median(p))
        semis = 12 * np.log2(p / median)
        semis = semis[np.abs(semis) < 12]  # drop octave errors
        result["median_hz"] = round(median)
        result["variation_semitones"] = round(float(np.std(semis)), 1)
    return result


def steady_sounds(audio: np.ndarray, min_len: float = 0.3) -> list[tuple[float, float]]:
    """Stretches of steady, flat-pitched voiced sound, like "uhhh" or "ummm".

    Normal speech changes pitch and sound every few hundredths of a second; a hesitation sound holds
    one pitch. Returns (start, end) times in seconds for runs of at least `min_len`.
    """
    size, hop, step = 640, 160, 0.01
    frames = _frames(audio, size=size, hop=hop)
    if not len(frames):
        return []
    rms = np.sqrt(np.mean(frames ** 2, axis=1)) + 1e-9
    db = 20 * np.log10(rms)
    loud = db > (np.percentile(db, 90) - 18)
    lo, hi = SAMPLE_RATE // 400, SAMPLE_RATE // 75
    spectrum = np.fft.rfft(frames * np.hanning(size), n=2 * size, axis=1)
    ac = np.fft.irfft(np.abs(spectrum) ** 2, axis=1)[:, :size]
    lags = lo + np.argmax(ac[:, lo:hi], axis=1)
    peak = ac[np.arange(len(ac)), lags] / np.maximum(ac[:, 0], 1e-9)
    voiced = loud & (peak > 0.45)
    pitch = SAMPLE_RATE / lags
    steady = np.zeros(len(frames), dtype=bool)
    steady[1:] = voiced[1:] & voiced[:-1] & (np.abs(np.log2(pitch[1:] / pitch[:-1])) < 0.035)
    runs, i = [], 0
    while i < len(steady):
        if steady[i]:
            j = i
            while j < len(steady) and steady[j]:
                j += 1
            if (j - i) * step >= min_len:
                runs.append((round(i * step, 2), round(j * step + size / SAMPLE_RATE, 2)))
            i = j
        else:
            i += 1
    return runs


def find_filled_pauses(audio: np.ndarray, words: list[dict], heard: list[dict]) -> list[dict]:
    """Hesitation sounds ("um", "uh", "hmm") that speech-to-text left out.

    Speech-to-text often skips these sounds and stretches the neighbouring word over them. So a steady
    hesitation sound counts when it sits in a gap between words, or inside a word that lasts far longer
    than its letters need. Sounds next to a filler word that was already transcribed are skipped.
    """
    if not words:
        return []
    heard_times = [f["start"] for f in heard]
    found = []
    for start, end in steady_sounds(audio):
        if any(start - 0.4 <= t <= end + 0.4 for t in heard_times):
            continue
        mid = (start + end) / 2
        holder = next((w for w in words if w["start"] <= mid <= w["end"]), None)
        if holder is not None:
            letters = len(_clean(holder["word"])) or 1
            expected = 0.12 + 0.07 * letters
            if (holder["end"] - holder["start"]) - expected < 0.3:
                continue  # a normal word, just said slowly
        if found and start - found[-1]["start"] < 0.6:
            continue
        found.append({"word": "um / uh", "start": round(start, 2), "kind": "sound"})
    return found


def _pace_score(wpm: float) -> float:
    if 120 <= wpm <= 160:
        return 10.0
    off = 120 - wpm if wpm < 120 else wpm - 160
    return max(2.0, 10 - off / 10)


def analyse(audio_bytes: bytes) -> dict:
    """Full pipeline: decode, transcribe, measure. Returns the transcript and metrics."""
    audio = decode(audio_bytes)
    duration = len(audio) / SAMPLE_RATE
    if duration < 1.0:
        raise SpeechError("The recording is too short. Speak for at least a few seconds.")

    text, words = transcribe(audio)
    if len(words) < 3:
        raise SpeechError("No words were heard. Check your microphone and try again.")

    speaking = max(words[-1]["end"] - words[0]["start"], 1.0)
    wpm = round(len(words) / (speaking / 60))
    fillers = find_fillers(words)
    fillers = sorted(fillers + find_filled_pauses(audio, words, fillers), key=lambda f: f["start"])
    pauses = find_pauses(words)
    sound = pitch_and_volume(audio)
    minutes = speaking / 60

    fillers_per_min = len(fillers) / minutes
    pauses_per_min = len(pauses) / minutes
    variation = sound["variation_semitones"]

    if variation is None:
        pitch_label, pitch_score = "unknown", None
    elif variation < 1.5:
        pitch_label, pitch_score = "monotone", 4.0
    elif variation < 2.5:
        pitch_label, pitch_score = "a little flat", 7.0
    elif variation <= 6:
        pitch_label, pitch_score = "natural", 10.0
    else:
        pitch_label, pitch_score = "very varied", 8.0

    parts = {
        "pace": round(_pace_score(wpm), 1),
        "fillers": round(max(2.0, 10 - max(0.0, fillers_per_min - 1) * 1.5), 1),
        "pauses": round(max(2.0, 10 - max(0.0, pauses_per_min - 1) * 2), 1),
    }
    if pitch_score is not None:
        parts["pitch"] = pitch_score

    tips = []
    if wpm > 160:
        tips.append(f"You spoke at {wpm} words per minute. Slow down to around 140 so each point lands.")
    elif wpm < 110:
        tips.append(f"You spoke at {wpm} words per minute. Pick up the pace a little to sound confident.")
    if fillers_per_min > 2:
        common = max({f["word"] for f in fillers}, key=lambda w: sum(f["word"] == w for f in fillers))
        tips.append(f'You used {len(fillers)} filler words, most often "{common}". '
                    "Take a short silent breath instead.")
    if pauses:
        tips.append(f"You had {len(pauses)} long pause{'s' if len(pauses) > 1 else ''}. "
                    "If you need time, say 'Let me think about that' once, then answer.")
    if pitch_label in ("monotone", "a little flat"):
        tips.append("Your voice stayed quite flat. Lift your tone on the key result to show energy.")
    if not tips:
        tips.append("Your delivery was steady and clear. Keep this pace.")

    return {
        "transcript": text,
        "metrics": {
            "duration_sec": round(duration, 1),
            "speaking_sec": round(speaking, 1),
            "word_count": len(words),
            "wpm": wpm,
            "filler_count": len(fillers),
            "fillers": fillers,
            "pauses": pauses,
            "pitch_hz": sound["median_hz"],
            "pitch_variation": variation,
            "pitch_label": pitch_label,
            "volume_variation_db": sound["volume_variation_db"],
            "scores": parts,
            "voice_score": round(sum(parts.values()) / len(parts), 1),
            "tips": tips,
        },
    }
