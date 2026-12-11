"""Build bundled stroke paths for the kana taught in Writing Foundations."""

import argparse
import json
import re

from build_all_levels import ROOT, strokes


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    course = ROOT / "supabase/functions/api/services/course/n5-writing-v2.ts"
    groups = re.findall(r'kana\("[^"]+", "([ぁ-ゖァ-ヺ]+)"', course.read_text(encoding="utf-8"))
    characters = sorted(set("".join(groups)))
    diagrams = strokes([{"character": character} for character in characters])
    content = json.dumps({item["kanjiCharacter"]: item["paths"] for item in diagrams}, ensure_ascii=False, indent=2) + "\n"
    output = ROOT / "src/kana-strokes.json"
    if args.check:
        assert output.read_text(encoding="utf-8") == content, "Rebuild with python scripts/build_kana_strokes.py"
    else:
        output.write_text(content, encoding="utf-8")
    print(f"Validated {len(diagrams)} kana stroke diagrams.")


if __name__ == "__main__":
    main()
