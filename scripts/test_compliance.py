"""Offline checks for the DPDP-aware age-gate and audit conventions."""

from datetime import date
from pathlib import Path

from src.compliance.models import compute_age, is_minor_for_date


def main() -> None:
    today = date(2026, 8, 16)
    assert compute_age(date(2010, 8, 16), today) == 16
    assert compute_age(date(2008, 8, 17), today) == 17
    assert compute_age(date(2008, 8, 16), today) == 18
    assert is_minor_for_date(date(2010, 8, 16), today)
    assert not is_minor_for_date(date(2008, 8, 16), today)

    schema = Path("apps/server/src/db/schema.sql").read_text()
    assert "CREATE TABLE IF NOT EXISTS consent_records" in schema
    assert "consent_records_immutable_update" in schema
    assert "detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()" in schema
    assert "detecte    detecte" not in schema
    assert "CREATE TABLE IF NOT EXISTS learner_profiles" in schema
    print("DPDP-aware compliance checks passed")


if __name__ == "__main__":
    main()
