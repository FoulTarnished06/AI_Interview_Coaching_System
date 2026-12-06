import pytest

from app.llm.base import LLMError, parse_json
from app.services.interview import clean_annotations


def test_parse_json_handles_fences_and_extra_text():
    assert parse_json('{"a": 1}') == {"a": 1}
    assert parse_json('```json\n{"a": 2}\n```') == {"a": 2}
    assert parse_json('Here you go: {"a": 3} hope that helps') == {"a": 3}


def test_parse_json_rejects_non_json():
    with pytest.raises(LLMError):
        parse_json("no json here")
    with pytest.raises(LLMError):
        parse_json("[1, 2, 3]")


def test_annotations_must_quote_the_answer_exactly():
    answer = "Um, basically we compared both. We chose Postgres and cut query time by 40%."
    raw = [
        {"quote": "We chose Postgres and cut query time by 40%.", "kind": "strong", "note": "Good"},
        {"quote": "Um, basically", "kind": "cut", "note": "Cut"},
        {"quote": "words that are not there", "kind": "vague", "note": "x"},
        {"quote": "basically we compared", "kind": "vague", "note": "overlaps"},
        {"quote": "compared both", "kind": "nonsense", "note": "bad kind"},
    ]
    result = clean_annotations(raw, answer)
    assert [a["kind"] for a in result] == ["cut", "strong"]
    for a in result:
        assert answer[a["start"]:a["end"]] == a["quote"]
