import pytest

from app.services.application_state import (
    ACCEPTED,
    INTERVIEW,
    RECEIVED,
    REJECTED,
    UNDER_REVIEW,
    InvalidTransition,
    allowed_next,
    can_transition,
    ensure_transition,
)


def test_happy_path_is_allowed_step_by_step():
    path = [RECEIVED, UNDER_REVIEW, INTERVIEW, ACCEPTED]
    for current, target in zip(path, path[1:], strict=False):
        assert can_transition(current, target)


def test_skipping_a_step_is_refused():
    assert not can_transition(RECEIVED, INTERVIEW)
    with pytest.raises(InvalidTransition):
        ensure_transition(RECEIVED, ACCEPTED)


def test_rejection_is_possible_from_every_live_status():
    for status in (RECEIVED, UNDER_REVIEW, INTERVIEW):
        assert can_transition(status, REJECTED)


def test_terminal_statuses_never_move():
    for status in (ACCEPTED, REJECTED):
        assert allowed_next(status) == []
        with pytest.raises(InvalidTransition):
            ensure_transition(status, UNDER_REVIEW)


def test_unknown_status_is_refused():
    with pytest.raises(InvalidTransition):
        ensure_transition(RECEIVED, "MAYBE")
