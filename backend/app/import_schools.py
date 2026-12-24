"""CLI: import a CSV/JSON list of schools and specialties and print the report.

python -m app.import_schools data/schools.csv
python -m app.import_schools data/schools.json
"""

import json
import sys
from pathlib import Path

from .db import SessionLocal, engine
from .models import Base
from .services.importer import apply_import, parse_schools_file


def main(path: str) -> int:
    source = Path(path)
    if not source.exists():
        print(f"File not found: {source}")
        return 2

    Base.metadata.create_all(bind=engine)
    report = parse_schools_file(source.name, source.read_text(encoding="utf-8-sig"))

    with SessionLocal() as db:
        summary = apply_import(db, report)

    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python -m app.import_schools <file.csv|file.json>")
        raise SystemExit(2)
    raise SystemExit(main(sys.argv[1]))
