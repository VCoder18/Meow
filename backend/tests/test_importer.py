from app.services.importer import parse_schools_csv

DIRTY_CSV = """ecole,ville,specialite
USTHB,Alger,Informatique
 usthb ,  alger , informatique 
ESI,Alger,Reseaux
ESI,,Réseaux
,Alger,Informatique
Université de Blida 1,Blida,Electronique
"""


def test_clean_rows_are_imported_with_normalized_casing():
    report = parse_schools_csv(DIRTY_CSV)
    first = report.rows[0]
    assert (first.school, first.city, first.specialty) == ("USTHB", "Alger", "Informatique")


def test_header_and_blank_lines_are_skipped():
    report = parse_schools_csv(DIRTY_CSV)
    assert all(row.school.lower() != "ecole" for row in report.rows)
    assert report.rejected == [] or all(item["line"] > 1 for item in report.rejected)


def test_duplicate_school_and_specialty_is_rejected_with_a_reason():
    report = parse_schools_csv(DIRTY_CSV)
    reasons = [item["reason"] for item in report.rejected]
    assert "duplicate school + specialty" in reasons


def test_missing_school_name_is_rejected_with_its_line_number():
    report = parse_schools_csv(DIRTY_CSV)
    missing = [item for item in report.rejected if item["reason"] == "missing school name"]
    assert len(missing) == 1
    assert missing[0]["line"] == 6


def test_row_with_too_few_columns_is_reported_not_crashed():
    report = parse_schools_csv("USTHB,Alger\n")
    assert report.rows == []
    assert "expected 3 columns" in report.rejected[0]["reason"]


def test_semicolon_files_are_supported():
    report = parse_schools_csv("USTHB;Alger;Informatique\n")
    assert report.rows[0].school == "USTHB"


def test_acronyms_and_french_articles_keep_their_shape():
    report = parse_schools_csv(
        "ESI,Alger,Ingénierie des Systèmes d'Information\n"
        "université de béjaïa,béjaïa,génie civil\n"
    )
    assert report.rows[0].specialty == "Ingénierie des Systèmes d'Information"
    assert report.rows[1].school == "Université de Béjaïa"
    assert report.rows[1].city == "Béjaïa"


def test_json_files_are_supported_with_the_same_report():
    from app.services.importer import parse_schools_json

    report = parse_schools_json(
        '[{"ecole": "USTHB", "ville": "Alger", "specialite": "Informatique"},'
        ' {"ecole": "", "ville": "Alger", "specialite": "Informatique"}]'
    )
    assert len(report.rows) == 1
    assert report.rejected[0]["reason"] == "missing school name"


def test_broken_json_is_reported_not_crashed():
    from app.services.importer import parse_schools_json

    report = parse_schools_json("{not json")
    assert report.rows == []
    assert "invalid JSON" in report.rejected[0]["reason"]
