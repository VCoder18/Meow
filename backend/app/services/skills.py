"""Skill normalization and the matching score.

This module is the answer to "how do you compare a student to an offer?".
It is deliberately pure: no database, no HTTP, so it is cheap to test and easy to
explain during the live code audit.
"""

import re
from dataclasses import dataclass

# Words that mean the same skill. The first entry is the canonical form.
ALIAS_GROUPS: list[tuple[str, ...]] = [
    ("javascript", "js", "ecmascript"),
    ("typescript", "ts"),
    ("node.js", "node", "nodejs"),
    ("react", "reactjs", "react.js"),
    ("vue", "vuejs", "vue.js"),
    ("angular", "angularjs"),
    ("python", "py"),
    ("postgresql", "postgres", "psql"),
    ("mysql", "mariadb"),
    ("machine learning", "ml"),
    ("deep learning", "dl"),
    ("artificial intelligence", "ai"),
    ("natural language processing", "nlp"),
    ("html", "html5"),
    ("css", "css3"),
    ("c++", "cpp"),
    ("c#", "csharp", "c sharp"),
    ("rest", "rest api", "restful"),
    ("docker", "containers"),
    ("kubernetes", "k8s"),
    ("continuous integration", "ci"),
    ("unit testing", "tests unitaires"),
    ("figma", "figma design"),
    ("sql", "structured query language"),
    ("git", "git scm"),
    ("excel", "microsoft excel"),
]

_CANONICAL_BY_ALIAS = {alias: group[0] for group in ALIAS_GROUPS for alias in group}
_KEEP = re.compile(r"[^a-z0-9+#. ]")


def normalize(text: str) -> str:
    """Lowercase, collapse whitespace, drop punctuation that carries no meaning."""
    cleaned = text.strip().lower()
    cleaned = cleaned.replace("_", " ").replace("/", " ")
    cleaned = _KEEP.sub("", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip(" .")
    return _CANONICAL_BY_ALIAS.get(cleaned, cleaned)


def normalize_all(values: list[str]) -> list[str]:
    """Normalize a list, drop empties and duplicates, keep a stable order."""
    seen: set[str] = set()
    result: list[str] = []
    for value in values:
        canonical = normalize(value)
        if canonical and canonical not in seen:
            seen.add(canonical)
            result.append(canonical)
    return result


@dataclass(frozen=True)
class MatchResult:
    score: int
    matched: list[str]
    missing: list[str]

    @property
    def is_full_match(self) -> bool:
        return bool(self.matched) and not self.missing


def score_match(student_skills: list[str], required_skills: list[str]) -> MatchResult:
    """Percentage of the offer's required skills the student covers.

    Every required skill weighs 1, so the score is simply
    (matched / required) * 100, rounded. Non-skill criteria (school, level, city)
    are filters handled elsewhere: keeping them out of the number is what makes
    the number explainable.
    """
    required = normalize_all(required_skills)
    if not required:
        return MatchResult(score=0, matched=[], missing=[])

    owned = set(normalize_all(student_skills))
    matched = [skill for skill in required if skill in owned]
    missing = [skill for skill in required if skill not in owned]
    score = round(100 * len(matched) / len(required))
    return MatchResult(score=score, matched=matched, missing=missing)
