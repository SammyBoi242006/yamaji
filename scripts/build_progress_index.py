"""Index existing journal IDs using the bundled all-level OpenJLPT migration."""
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sql = (root / "supabase/migrations/20261208000000_all_levels.sql").read_text(encoding="utf-8")
levels = {f"N{i}": {"Kanji": [], "Vocabulary": [], "Grammar": [], "Radicals": []} for i in range(5, 0, -1)}
for table, subject in [("kanji", "Kanji"), ("vocabulary", "Vocabulary"), ("grammar_patterns", "Grammar")]:
    rows = sql.split(f"INSERT INTO public.{table} (", 1)[1].splitlines()[1:]
    for row in rows:
        if not row.startswith("  ('"):
            break
        key = row.split("'")[1]
        level = levels[re.search("'(N[1-5])'", row)[1]]
        level[subject].append(key)
        if subject == "Kanji":
            number = int(row.rsplit(", ", 2)[1])
            if number not in level["Radicals"]:
                level["Radicals"].append(number)
for name, level in levels.items():
    for kind, items in level.items():
        assert items and len(items) == len(set(items)), (name, kind)
    print(name, {k: len(v) for k, v in level.items()})
(root / "src/progressIndex.json").write_text(json.dumps(levels, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
