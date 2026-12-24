from app.services.skills import MatchResult, normalize, normalize_all, score_match


def test_normalize_lowercases_and_collapses_spaces():
    assert normalize("  Machine   Learning ") == "machine learning"


def test_normalize_maps_aliases_to_one_canonical_form():
    assert normalize("JS") == "javascript"
    assert normalize("React.js") == "react"
    assert normalize("NODE") == "node.js"


def test_normalize_keeps_c_and_cpp_distinct():
    assert normalize("C++") == "c++"
    assert normalize("C#") == "c#"
    assert normalize("C") == "c"


def test_normalize_all_drops_duplicates_and_keeps_order():
    assert normalize_all(["JS", "javascript", " Python ", ""]) == ["javascript", "python"]


def test_score_is_full_when_every_required_skill_is_covered_by_an_alias():
    result = score_match(["JS", "reactjs"], ["JavaScript", "React"])
    assert result == MatchResult(score=100, matched=["javascript", "react"], missing=[])


def test_score_is_the_share_of_required_skills_covered():
    result = score_match(["Python", "Docker"], ["Python", "Docker", "PostgreSQL", "Linux"])
    assert result.score == 50
    assert result.matched == ["python", "docker"]
    assert result.missing == ["postgresql", "linux"]


def test_score_rounds_to_the_nearest_integer():
    # 1 of 3 required skills -> 33.33 -> 33
    assert score_match(["python"], ["python", "sql", "git"]).score == 33


def test_offer_without_required_skills_scores_zero():
    assert score_match(["python"], []).score == 0


def test_student_without_skills_scores_zero():
    assert score_match([], ["python", "sql"]).score == 0
