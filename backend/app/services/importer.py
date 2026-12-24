"""Bulk import of the university specialties list.

The source file is "dirty" on purpose: inconsistent casing, stray spaces, blank
lines, duplicated rows, broken rows. Every rejected line is reported with its
line number and the reason, which is exactly the import report the spec asks
for. Both CSV and JSON are accepted; the normalized rows fill the school and
specialty drop-downs.
"""

import csv
import io
import json
import re
from dataclasses import dataclass, field

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import School, Specialty

SAMPLE_HEADER_WORDS = {"ecole", "école", "school", "universite", "université", "etablissement"}
SMALL_WORDS = {"de", "du", "des", "la", "le", "les", "et", "d'", "l'"}


@dataclass
class SchoolRow:
    school: str
    city: str
    specialty: str


@dataclass
class ImportReport:
    rows: list[SchoolRow] = field(default_factory=list)
    rejected: list[dict] = field(default_factory=list)

    def reject(self, line: int, reason: str, raw: str) -> None:
        self.rejected.append({"line": line, "reason": reason, "raw": raw})


def _clean(value: str) -> str:
    return re.sub(r"\s+", " ", value.replace("\t", " ")).strip()


def _title(value: str) -> str:
    """Normalize casing without destroying acronyms (USTHB, ESI) or French articles."""
    words = _clean(value).split(" ")
    normalized: list[str] = []
    for index, word in enumerate(words):
        if not word:
            continue
        lower_word = word.lower()
        if word.isupper() and len(word) >= 2:
            normalized.append(word)
        elif index > 0 and lower_word in SMALL_WORDS:
            normalized.append(lower_word)
        elif index > 0 and lower_word.startswith(("d'", "l'")):
            normalized.append(lower_word[:2] + lower_word[2:3].upper() + lower_word[3:])
        else:
            normalized.append(word[:1].upper() + word[1:].lower())
    return " ".join(normalized)


def _read_rows(text: str) -> list[list[str]]:
    lines = text.splitlines()
    first_line = lines[0] if lines else ""
    delimiter = ";" if first_line.count(";") > first_line.count(",") else ","
    return [row for row in csv.reader(io.StringIO(text), delimiter=delimiter)]


def _add_row(
    report: ImportReport,
    seen: set[tuple[str, str]],
    line_number: int,
    school: str,
    city: str,
    specialty: str,
    raw: str,
) -> None:
    school, city, specialty = _title(school), _title(city), _title(specialty)
    if not school:
        report.reject(line_number, "missing school name", raw)
        return
    if len(school) < 3:
        report.reject(line_number, "school name too short", raw)
        return
    if not specialty:
        report.reject(line_number, "missing specialty", raw)
        return

    key = (school.casefold(), specialty.casefold())
    if key in seen:
        report.reject(line_number, "duplicate school + specialty", raw)
        return

    seen.add(key)
    report.rows.append(SchoolRow(school=school, city=city, specialty=specialty))


def parse_schools_csv(text: str) -> ImportReport:
    """Turn the raw CSV into clean rows plus a rejection report."""
    report = ImportReport()
    seen: set[tuple[str, str]] = set()

    for line_number, row in enumerate(_read_rows(text), start=1):
        if not row or not any(cell.strip() for cell in row):
            continue

        cells = [_clean(cell) for cell in row]
        if line_number == 1 and cells[0].lower() in SAMPLE_HEADER_WORDS:
            continue

        if len(cells) < 3:
            report.reject(
                line_number, "expected 3 columns: school, city, specialty", ",".join(cells)
            )
            continue

        _add_row(report, seen, line_number, cells[0], cells[1], cells[2], ",".join(cells))

    return report


def parse_schools_json(text: str) -> ImportReport:
    """Same contract as the CSV parser, for a JSON array of school rows."""
    report = ImportReport()
    try:
        payload = json.loads(text)
    except json.JSONDecodeError as error:
        report.reject(0, f"invalid JSON: {error.msg}", text[:120])
        return report

    if isinstance(payload, dict):
        payload = payload.get("schools", payload.get("ecoles", []))

    if not isinstance(payload, list):
        report.reject(0, "expected a list of school rows", text[:120])
        return report

    seen: set[tuple[str, str]] = set()
    for index, item in enumerate(payload, start=1):
        if not isinstance(item, dict):
            report.reject(index, "row is not an object", json.dumps(item)[:120])
            continue
        school = str(item.get("ecole", item.get("school", "")) or "")
        city = str(item.get("ville", item.get("city", "")) or "")
        specialty = str(
            item.get("specialite", item.get("spécialité", item.get("specialty", ""))) or ""
        )
        _add_row(report, seen, index, school, city, specialty, json.dumps(item, ensure_ascii=False))

    return report


def parse_schools_file(name: str, text: str) -> ImportReport:
    return parse_schools_json(text) if name.lower().endswith(".json") else parse_schools_csv(text)


def apply_import(db: Session, report: ImportReport) -> dict:
    """Persist the clean rows, skipping anything already in the database."""
    created_schools = 0
    created_specialties = 0
    existing_rows = 0

    for row in report.rows:
        school = db.scalar(select(School).where(School.name == row.school))
        if school is None:
            same_name = db.scalar(select(School).where(School.name.ilike(row.school)))
            school = same_name
        if school is None:
            school = School(name=row.school, city=row.city)
            db.add(school)
            db.flush()
            created_schools += 1
        elif not school.city and row.city:
            school.city = row.city

        specialty = db.scalar(
            select(Specialty).where(
                Specialty.school_id == school.id, Specialty.name.ilike(row.specialty)
            )
        )
        if specialty is not None:
            existing_rows += 1
            continue

        db.add(Specialty(school_id=school.id, name=row.specialty))
        created_specialties += 1

    db.commit()
    return {
        "imported": len(report.rows),
        "created_schools": created_schools,
        "created_specialties": created_specialties,
        "skipped_existing": existing_rows,
        "rejected": report.rejected,
    }
