"""Astrologer billing — MySQL data-access layer."""
from app.core.db import db_pool


def create_billing(data: dict) -> int:
    query = """
        INSERT INTO astrologer_billing
            (txnid, user_id, astrologer_id, astrologer_name, astrologer_slug,
             price_per_minute, duration_minutes, amount_paise,
             status, phone, email, customer_name)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,'pending',%s,%s,%s)
    """
    conn = db_pool.get_connection()
    cur = conn.cursor()
    try:
        cur.execute(query, (
            data["txnid"], data["user_id"], data["astrologer_id"],
            data.get("astrologer_name"), data.get("astrologer_slug"),
            data["price_per_minute"], data.get("duration_minutes", 30),
            data["amount_paise"],
            data.get("phone"), data.get("email"), data.get("customer_name"),
        ))
        conn.commit()
        return cur.lastrowid
    finally:
        cur.close()
        conn.close()


def get_by_txnid(txnid: str) -> dict | None:
    conn = db_pool.get_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT * FROM astrologer_billing WHERE txnid = %s", (txnid,))
        return cur.fetchone()
    finally:
        cur.close()
        conn.close()


def update_status(txnid: str, status: str, mihpayid: str | None, payu_status: str) -> None:
    conn = db_pool.get_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            "UPDATE astrologer_billing SET status=%s, payu_mihpayid=%s, payu_status=%s WHERE txnid=%s",
            (status, mihpayid, payu_status, txnid),
        )
        conn.commit()
    finally:
        cur.close()
        conn.close()
