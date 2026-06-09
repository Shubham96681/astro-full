"""User delivery addresses — MySQL only."""
from app.core.db import db_pool

_CREATE_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS user_addresses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    label VARCHAR(64) NULL,
    line1 VARCHAR(255) NOT NULL,
    city VARCHAR(120) NOT NULL,
    state VARCHAR(120) NOT NULL DEFAULT '',
    pincode VARCHAR(6) NOT NULL,
    is_default TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_addresses_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
"""


def _ensure_state_column() -> None:
    conn = db_pool.get_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT COUNT(*) AS cnt FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'user_addresses'
              AND COLUMN_NAME = 'state'
            """
        )
        if cur.fetchone()["cnt"] == 0:
            cur.execute(
                "ALTER TABLE user_addresses ADD COLUMN state VARCHAR(120) NOT NULL DEFAULT '' AFTER city"
            )
            conn.commit()
    finally:
        cur.close()
        conn.close()


def ensure_table() -> None:
    conn = db_pool.get_connection()
    cur = conn.cursor()
    try:
        cur.execute(_CREATE_TABLE_SQL)
        conn.commit()
    finally:
        cur.close()
        conn.close()
    _ensure_state_column()


def _row_to_dict(row: dict) -> dict:
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "label": row.get("label"),
        "line1": row["line1"],
        "city": row["city"],
        "state": row.get("state") or "",
        "pincode": row["pincode"],
        "is_default": bool(row.get("is_default")),
    }


def list_by_user_id(user_id: str) -> list[dict]:
    ensure_table()
    conn = db_pool.get_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT * FROM user_addresses
            WHERE user_id = %s
            ORDER BY is_default DESC, id DESC
            """,
            (user_id,),
        )
        return [_row_to_dict(row) for row in cur.fetchall()]
    finally:
        cur.close()
        conn.close()


def create(data: dict) -> dict:
    ensure_table()
    conn = db_pool.get_connection()
    cur = conn.cursor()
    try:
        if data.get("is_default"):
            cur.execute(
                "UPDATE user_addresses SET is_default = 0 WHERE user_id = %s",
                (data["user_id"],),
            )
        cur.execute(
            """
            INSERT INTO user_addresses (user_id, label, line1, city, state, pincode, is_default)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            """,
            (
                data["user_id"],
                data.get("label"),
                data["line1"],
                data["city"],
                data.get("state") or "",
                data["pincode"],
                1 if data.get("is_default") else 0,
            ),
        )
        new_id = cur.lastrowid
        conn.commit()
        cur.execute("SELECT * FROM user_addresses WHERE id = %s", (new_id,))
        row = cur.fetchone()
        return _row_to_dict(row)
    finally:
        cur.close()
        conn.close()
