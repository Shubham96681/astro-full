"""OTP data-access layer — matches existing otp_requests table schema.

Actual columns: id, user_id, phone, otp_code, expires_at, attempts, verified, created_at
"""
from datetime import datetime, timezone

from app.core.db import db_pool


def create_otp(mobile: str, otp: str, expires_at: datetime) -> int:
    query = (
        "INSERT INTO otp_requests (phone, otp_code, expires_at, verified) "
        "VALUES (%s, %s, %s, 0)"
    )
    conn = db_pool.get_connection()
    cur = conn.cursor()
    try:
        cur.execute(query, (mobile, otp, expires_at.strftime("%Y-%m-%d %H:%M:%S")))
        conn.commit()
        return cur.lastrowid
    finally:
        cur.close()
        conn.close()


def get_latest_otp(mobile: str) -> dict | None:
    query = (
        "SELECT * FROM otp_requests "
        "WHERE phone = %s AND verified = 0 "
        "ORDER BY created_at DESC LIMIT 1"
    )
    conn = db_pool.get_connection()
    cur = conn.cursor()
    try:
        cur.execute(query, (mobile,))
        return cur.fetchone()
    finally:
        cur.close()
        conn.close()


def mark_verified(otp_id: int) -> None:
    conn = db_pool.get_connection()
    cur = conn.cursor()
    try:
        cur.execute("UPDATE otp_requests SET verified = 1 WHERE id = %s", (otp_id,))
        conn.commit()
    finally:
        cur.close()
        conn.close()


def increment_attempts(otp_id: int) -> int:
    """Increment attempts and return the updated value."""
    conn = db_pool.get_connection()
    cur = conn.cursor()
    try:
        cur.execute("UPDATE otp_requests SET attempts = COALESCE(attempts, 0) + 1 WHERE id = %s", (otp_id,))
        conn.commit()
        cur.execute("SELECT COALESCE(attempts, 0) AS attempts FROM otp_requests WHERE id = %s", (otp_id,))
        row = cur.fetchone()
        return int(row["attempts"]) if row else 0
    finally:
        cur.close()
        conn.close()


def invalidate_previous_otps(mobile: str) -> None:
    conn = db_pool.get_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            "UPDATE otp_requests SET verified = 1 WHERE phone = %s AND verified = 0",
            (mobile,),
        )
        conn.commit()
    finally:
        cur.close()
        conn.close()
