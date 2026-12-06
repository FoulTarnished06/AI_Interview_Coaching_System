import numpy as np

from app.services import speech

SR = speech.SAMPLE_RATE


def _words(*items):
    return [{"word": w, "start": s, "end": e} for w, s, e in items]


def test_filler_words_and_phrases():
    words = _words(("Um,", 0, 0.3), ("so", 0.3, 0.5), ("you", 0.5, 0.6), ("know", 0.6, 0.8),
                   ("I", 0.8, 0.9), ("basically", 0.9, 1.4), ("like", 1.4, 1.6), ("pizza", 1.6, 2.0))
    found = [f["word"] for f in speech.find_fillers(words)]
    assert found == ["um", "you know", "basically"]  # "like" is too often a real word to count


def test_long_pauses():
    words = _words(("one", 0, 0.5), ("two", 0.6, 1.0), ("three", 3.5, 4.0))
    assert speech.find_pauses(words) == [{"start": 1.0, "end": 3.5}]


def _vowel(seconds, f0=125.0):
    t = np.arange(int(seconds * SR)) / SR
    wave = sum((0.6 / k) * np.sin(2 * np.pi * f0 * k * t) for k in range(1, 12)) * 0.12
    return (wave * np.minimum(1, np.minimum(t / 0.05, (seconds - t) / 0.05))).astype(np.float32)


def _gliding(seconds):
    """A voiced sound whose pitch keeps moving, like normal speech."""
    t = np.arange(int(seconds * SR)) / SR
    f0 = 110 + 60 * np.sin(2 * np.pi * 3 * t)
    phase = 2 * np.pi * np.cumsum(f0) / SR
    return (0.1 * np.sin(phase) + 0.05 * np.sin(2 * phase)).astype(np.float32)


def test_steady_hesitation_sound_is_found_in_a_gap():
    audio = np.concatenate([_gliding(1.0), np.zeros(SR // 4, np.float32), _vowel(0.6), np.zeros(SR // 4, np.float32), _gliding(1.0)])
    words = _words(("first", 0.0, 1.0), ("second", 2.1, 3.1))
    found = speech.find_filled_pauses(audio, words, [])
    assert len(found) == 1 and 1.2 <= found[0]["start"] <= 1.4


def test_moving_pitch_is_not_a_hesitation():
    audio = _gliding(3.0)
    words = _words(("talking", 0.0, 1.5), ("normally", 1.5, 3.0))
    assert speech.find_filled_pauses(audio, words, []) == []


def test_sound_next_to_a_transcribed_um_is_not_counted_twice():
    audio = np.concatenate([_gliding(1.0), _vowel(0.6), _gliding(1.0)])
    words = _words(("first", 0.0, 1.0), ("um", 1.0, 1.6), ("second", 1.6, 2.6))
    heard = speech.find_fillers(words)
    assert speech.find_filled_pauses(audio, words, heard) == []
