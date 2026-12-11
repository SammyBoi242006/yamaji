from __future__ import annotations

import hashlib
import json
from datetime import date
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "datasets" / "raw"
OUT = ROOT / "datasets" / "processed" / "n5"
TODAY = date.today().isoformat()


def load(name: str) -> list[dict[str, Any]]:
    with (RAW / name).open(encoding="utf-8") as file:
        value = json.load(file)
    if not isinstance(value, list):
        raise ValueError(f"{name} must contain a JSON list")
    return value


def ordered_sentences(vocab_raw, grammar_raw) -> dict[str, dict[str, Any]]:
    sentences: dict[str, dict[str, Any]] = {}
    for word in vocab_raw:
        for position, item in enumerate(word.get("examples") or []):
            tatoeba_id = item.get("tatoeba_id")
            sentence_id = (
                f"tatoeba-{tatoeba_id}"
                if tatoeba_id is not None
                else f"openjlpt-vocab-{word['id']}-{position}"
            )
            sentences.setdefault(
                sentence_id,
                {
                    "id": sentence_id,
                    "japanese": item["ja"],
                    "furigana": item.get("furigana"),
                    "english": item.get("en"),
                    "tatoebaId": tatoeba_id,
                    "sourceId": "openjlpt-vocabulary",
                },
            )
    for grammar in grammar_raw:
        for position, item in enumerate(grammar.get("examples") or []):
            sentence_id = f"openjlpt-grammar-{grammar['id']}-{position}"
            sentences[sentence_id] = {
                "id": sentence_id,
                "japanese": item["ja"],
                "furigana": item.get("furigana"),
                "english": item.get("en"),
                "tatoebaId": None,
                "sourceId": "openjlpt-grammar",
            }
    return sentences


def normalize(kanji_raw, vocab_raw, grammar_raw, *, legacy_n5=False):
    sources = {
        source["id"]: source
        for source in json.loads((ROOT / "datasets" / "sources.json").read_text(encoding="utf-8"))["sources"]
    }
    source_records = []
    for source_id in ("openjlpt-kanji", "openjlpt-vocabulary", "openjlpt-grammar"):
        source = sources[source_id]
        source_records.append({
            "id": source_id,
            "name": source["name"],
            "sourceUrl": source["source"],
            "version": source["version"],
            "license": source["license"],
            "attribution": source["attribution"],
            "downloadedAt": f"{source['downloaded_at']}T00:00:00.000Z",
            "notes": "JLPT level classification is a community estimate, not an official syllabus.",
        })

    kanji, readings, kanji_meanings, radicals, kanji_radicals = [], [], [], [], []
    seen_radicals: set[str] = set()
    for item in kanji_raw:
        character = item["character"]
        kanji.append({
            "character": character,
            "level": item["level"],
            "strokes": item.get("strokes"),
            "grade": item.get("grade"),
            "frequencyRank": item.get("freq"),
            "radical": item.get("radical"),
            "radicalNumber": item.get("radical_number"),
            "sourceId": item.get("sourceId", "openjlpt-kanji"),
        })
        for reading_type, key in (("on", "onyomi"), ("kun", "kunyomi"), ("nanori", "nanori")):
            if reading_type == "nanori" and not legacy_n5:
                continue
            readings.extend({
                "kanjiCharacter": character,
                "reading": reading,
                "readingType": reading_type,
                "position": position,
                "sourceId": item.get("sourceId", "openjlpt-kanji"),
            } for position, reading in enumerate(item.get(key) or []))
        kanji_meanings.extend({
            "kanjiCharacter": character,
            "language": "en",
            "meaning": meaning,
            "position": position,
            "sourceId": item.get("sourceId", "openjlpt-kanji"),
        } for position, meaning in enumerate((item.get("meanings") or [])[:None if legacy_n5 else 1]))
        radical = item.get("radical")
        if radical and len(radical) == 1 and radical not in seen_radicals:
            radicals.append({
                "character": radical,
                "radicalNumber": item.get("radical_number"),
                "sourceId": item.get("sourceId", "openjlpt-kanji"),
            })
            seen_radicals.add(radical)
        if radical and len(radical) == 1:
            kanji_radicals.append({
                "kanjiCharacter": character,
                "radicalCharacter": radical,
            })

    vocab, meanings, vocab_kanji, vocab_sentences = [], [], [], []
    kanji_set = {item["character"] for item in kanji}
    for item in vocab_raw:
        vocab.append({
            "id": item["id"],
            "word": item["word"],
            "reading": item["reading"],
            "romaji": item.get("romaji"),
            "level": item["level"],
            "jmdictId": item.get("jmdict_id"),
            "partOfSpeech": item.get("pos") or [],
            "sourceId": "openjlpt-vocabulary",
        })
        meanings.extend({
            "vocabularyId": item["id"],
            "language": "en",
            "meaning": meaning,
            "position": position,
            "sourceId": "openjlpt-vocabulary",
        } for position, meaning in enumerate(item.get("meanings") or []))
        for position, character in enumerate(dict.fromkeys(ch for ch in item["word"] if ch in kanji_set)):
            vocab_kanji.append({
                "vocabularyId": item["id"],
                "kanjiCharacter": character,
                "position": position,
                "sourceId": "openjlpt-vocabulary",
            })
        for position, example in enumerate(item.get("examples") or []):
            tatoeba_id = example.get("tatoeba_id")
            sentence_id = f"tatoeba-{tatoeba_id}" if tatoeba_id is not None else f"openjlpt-vocab-{item['id']}-{position}"
            vocab_sentences.append({
                "vocabularyId": item["id"],
                "sentenceId": sentence_id,
                "position": position,
            })

    grammar = [{
        "id": item["id"],
        "pattern": item["pattern"],
        "romaji": item.get("romaji"),
        "level": item["level"],
        "meaning": item["meaning"],
        "formation": item.get("formation"),
        "tags": item.get("tags") or [],
        "notes": item.get("notes"),
        "sourceId": "openjlpt-grammar",
    } for item in grammar_raw]
    grammar_sentences = [{
        "grammarId": item["id"],
        "sentenceId": f"openjlpt-grammar-{item['id']}-{position}",
        "position": position,
    } for item in grammar_raw for position, _ in enumerate(item.get("examples") or [])]
    sentence_rows = list(ordered_sentences(vocab_raw, grammar_raw).values())

    data = {
        "metadata": {
            "level": "N5" if legacy_n5 else "all",
            "processedAt": TODAY,
            "sourceCommit": "0d1d3410bec90bd4098a7c72de820543cb4f707c",
            "counts": {
                "kanji": len(kanji),
                "kanjiReadings": len(readings),
                "vocabulary": len(vocab),
                "grammar": len(grammar),
                "sentences": len(sentence_rows),
                "practiceQuestions": 0,
            },
        },
        "sources": source_records,
        "kanji": kanji,
        "kanjiReadings": readings,
        "kanjiMeanings": kanji_meanings,
        "radicals": radicals,
        "kanjiRadicals": kanji_radicals,
        "vocabulary": vocab,
        "vocabularyMeanings": meanings,
        "vocabularyKanji": vocab_kanji,
        "grammar": grammar,
        "sentences": sentence_rows,
        "vocabularySentences": vocab_sentences,
        "grammarSentences": grammar_sentences,
        "strokeOrders": [],
        "practiceQuestions": [],
        "practiceQuestionOptions": [],
    }
    if len({item["character"] for item in kanji}) != len(kanji):
        raise ValueError("Duplicate N5 kanji found")
    if len({item["id"] for item in vocab}) != len(vocab):
        raise ValueError("Duplicate N5 vocabulary IDs found")
    sentence_ids = {item["id"] for item in sentence_rows}
    if any(row["sentenceId"] not in sentence_ids for row in vocab_sentences + grammar_sentences):
        raise ValueError("A sentence relationship refers to a missing sentence")

    return data


def main() -> None:
    kanji_raw = load("openjlpt-kanji-n5.json")
    vocab_raw = load("openjlpt-vocab-n5.json")
    grammar_raw = load("openjlpt-grammar-n5.json")
    if any(row.get("level") != "N5" for rows in (kanji_raw, vocab_raw, grammar_raw) for row in rows):
        raise ValueError("N5 source files contain records from another level")

    data = normalize(kanji_raw, vocab_raw, grammar_raw, legacy_n5=True)
    OUT.mkdir(parents=True, exist_ok=True)
    output = OUT / "content.json"
    output.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    digest = hashlib.sha256(output.read_bytes()).hexdigest()
    print(f"Wrote {output.relative_to(ROOT)}")
    print(f"SHA-256 {digest}")
    print(json.dumps(data["metadata"]["counts"], indent=2))


if __name__ == "__main__":
    main()
