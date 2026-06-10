"""File-based enrolment storage — JSON index + CSV export on payment."""
import csv
import json
import re
import threading
from datetime import datetime, timezone
from pathlib import Path

_DATA_DIR = Path(__file__).resolve().parents[3] / "data"
_RECORDS_FILE = _DATA_DIR / "enrolment_records.json"
_CSV_FILE = _DATA_DIR / "astrologer_enrolments.csv"
_INVOICES_DIR = _DATA_DIR / "invoices"

_CSV_HEADERS = [
    "txnid", "name", "phone", "email", "role", "experience", "city",
    "plan", "referred_by", "amount_inr", "status", "mihpayid", "paid_at",
]

_lock = threading.Lock()

PLAN_AMOUNTS: dict[str, float] = {
    "silver": 3999.0,
    "gold": 4999.0,
    "diamond": 9999.0,
}


def _ensure_dirs() -> None:
    _DATA_DIR.mkdir(parents=True, exist_ok=True)
    _INVOICES_DIR.mkdir(parents=True, exist_ok=True)


def normalize_phone(raw: str) -> str:
    digits = re.sub(r"\D", "", raw or "")
    if len(digits) > 10:
        digits = digits[-10:]
    return digits


def plan_amount_inr(plan: str) -> float:
    lower = (plan or "").lower()
    for key, amount in PLAN_AMOUNTS.items():
        if key in lower:
            return amount
    return PLAN_AMOUNTS["silver"]


def _load_records() -> dict:
    _ensure_dirs()
    if not _RECORDS_FILE.exists():
        return {}
    try:
        return json.loads(_RECORDS_FILE.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return {}


def _save_records(records: dict) -> None:
    _ensure_dirs()
    _RECORDS_FILE.write_text(json.dumps(records, indent=2), encoding="utf-8")


def create_enrolment(data: dict) -> dict:
    with _lock:
        records = _load_records()
        records[data["txnid"]] = data
        _save_records(records)
    return data


def get_by_txnid(txnid: str) -> dict | None:
    with _lock:
        return _load_records().get(txnid)


def update_status(txnid: str, status: str, mihpayid: str | None, payu_status: str) -> dict | None:
    with _lock:
        records = _load_records()
        row = records.get(txnid)
        if not row:
            return None
        row["status"] = status
        row["payu_status"] = payu_status
        if mihpayid:
            row["mihpayid"] = mihpayid
        if status == "paid":
            row["paid_at"] = datetime.now(timezone.utc).isoformat()
        records[txnid] = row
        _save_records(records)
        return row


def append_to_csv(row: dict) -> None:
    _ensure_dirs()
    file_exists = _CSV_FILE.exists()
    with _lock:
        with _CSV_FILE.open("a", newline="", encoding="utf-8") as fh:
            writer = csv.DictWriter(fh, fieldnames=_CSV_HEADERS, extrasaction="ignore")
            if not file_exists:
                writer.writeheader()
            writer.writerow({k: row.get(k, "") for k in _CSV_HEADERS})


def invoice_path(txnid: str) -> Path:
    _ensure_dirs()
    return _INVOICES_DIR / f"{txnid}.pdf"
