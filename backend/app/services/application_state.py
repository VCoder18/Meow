"""The application lifecycle, in one place.

Every status change in the API goes through `ensure_transition`, so an illegal
transition is impossible to write by accident in a router.
"""

RECEIVED = "RECEIVED"
UNDER_REVIEW = "UNDER_REVIEW"
INTERVIEW = "INTERVIEW"
ACCEPTED = "ACCEPTED"
REJECTED = "REJECTED"

ALL_STATUSES = (RECEIVED, UNDER_REVIEW, INTERVIEW, ACCEPTED, REJECTED)

ALLOWED_TRANSITIONS: dict[str, frozenset[str]] = {
    RECEIVED: frozenset({UNDER_REVIEW, REJECTED}),
    UNDER_REVIEW: frozenset({INTERVIEW, REJECTED}),
    INTERVIEW: frozenset({ACCEPTED, REJECTED}),
    ACCEPTED: frozenset(),
    REJECTED: frozenset(),
}

TERMINAL_STATUSES = frozenset({ACCEPTED, REJECTED})


class InvalidTransition(ValueError):
    def __init__(self, current: str, target: str) -> None:
        super().__init__(f"Cannot move an application from {current} to {target}")
        self.current = current
        self.target = target


def can_transition(current: str, target: str) -> bool:
    return target in ALLOWED_TRANSITIONS.get(current, frozenset())


def ensure_transition(current: str, target: str) -> None:
    if target not in ALL_STATUSES:
        raise InvalidTransition(current, target)
    if not can_transition(current, target):
        raise InvalidTransition(current, target)


def allowed_next(current: str) -> list[str]:
    return sorted(ALLOWED_TRANSITIONS.get(current, frozenset()))
