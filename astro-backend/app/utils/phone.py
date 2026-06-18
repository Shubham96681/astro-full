"""Indian mobile normalization — shared across auth, payments, enrolment."""
import re


def normalize_indian_mobile(raw: str) -> str:
    """Strip non-digits and return the last 10 digits (handles +91 / 91 prefixes)."""
    digits = re.sub(r"\D", "", raw or "")
    if len(digits) > 10:
        digits = digits[-10:]
    return digits
