"""Store checkout orders — MySQL only."""
import json
import secrets

import pymysql

from app.core.db import db_pool

_CREATE_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS store_orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    txnid VARCHAR(25) NOT NULL UNIQUE,
    customer_name VARCHAR(120) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    items_json TEXT NOT NULL,
    subtotal_paise INT NOT NULL,
    delivery_paise INT NOT NULL,
    total_paise INT NOT NULL,
    payment_method VARCHAR(20) NOT NULL DEFAULT 'payonline',
    delivery_slot VARCHAR(32) NULL,
    coupon VARCHAR(64) NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    payu_mihpayid VARCHAR(64) NULL,
    payu_status VARCHAR(32) NULL,
    shopify_order_id VARCHAR(128) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_store_orders_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
"""


def _make_txnid(order_id: int) -> str:
    suffix = secrets.token_hex(3)[:5]
    return f"AN{order_id}{suffix}"[:25]


def ensure_table() -> None:
    conn = db_pool.get_connection()
    cur = conn.cursor()
    try:
        cur.execute(_CREATE_TABLE_SQL)
        try:
            cur.execute(
                "ALTER TABLE store_orders ADD COLUMN shopify_order_id VARCHAR(128) NULL"
            )
        except pymysql.err.OperationalError as exc:
            if exc.args[0] != 1060:
                raise
        conn.commit()
    finally:
        cur.close()
        conn.close()


def create_order(data: dict) -> tuple[int, str]:
    conn = db_pool.get_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            INSERT INTO store_orders
                (txnid, customer_name, phone, email, address, items_json,
                 subtotal_paise, delivery_paise, total_paise, payment_method,
                 delivery_slot, coupon, status)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
            """,
            (
                "pending",
                data["customer_name"],
                data["phone"],
                data["email"],
                data["address"],
                data["items_json"],
                data["subtotal_paise"],
                data["delivery_paise"],
                data["total_paise"],
                data["payment_method"],
                data.get("delivery_slot"),
                data.get("coupon"),
                data.get("status", "pending"),
            ),
        )
        order_id = cur.lastrowid
        txnid = _make_txnid(order_id)
        cur.execute("UPDATE store_orders SET txnid = %s WHERE id = %s", (txnid, order_id))
        conn.commit()
        return order_id, txnid
    finally:
        cur.close()
        conn.close()


def get_by_txnid(txnid: str) -> dict | None:
    conn = db_pool.get_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT * FROM store_orders WHERE txnid = %s", (txnid,))
        return cur.fetchone()
    finally:
        cur.close()
        conn.close()


def update_status(
    txnid: str,
    status: str,
    mihpayid: str | None = None,
    payu_status: str | None = None,
) -> None:
    conn = db_pool.get_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            UPDATE store_orders
            SET status = %s, payu_mihpayid = %s, payu_status = %s
            WHERE txnid = %s
            """,
            (status, mihpayid, payu_status, txnid),
        )
        conn.commit()
    finally:
        cur.close()
        conn.close()


def set_shopify_order_id(txnid: str, shopify_order_id: str) -> None:
    conn = db_pool.get_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            "UPDATE store_orders SET shopify_order_id = %s WHERE txnid = %s",
            (shopify_order_id, txnid),
        )
        conn.commit()
    finally:
        cur.close()
        conn.close()


def list_paid_without_shopify() -> list[dict]:
    conn = db_pool.get_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT * FROM store_orders
            WHERE status = 'paid' AND (shopify_order_id IS NULL OR shopify_order_id = '')
            ORDER BY id ASC
            """
        )
        return cur.fetchall()
    finally:
        cur.close()
        conn.close()


def items_from_json(items_json: str) -> list[dict]:
    try:
        return json.loads(items_json)
    except (TypeError, json.JSONDecodeError):
        return []
