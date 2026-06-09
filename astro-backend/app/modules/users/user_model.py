"""User data-access layer — MySQL USER table only."""
from app.core.db import db_pool


def create(user_data: dict):
    """INSERT a USER row. Returns the new row id (mirrors mysql2 result.insertId)."""
    query = (
        "INSERT INTO USER ("
        "UserId, Name, "
        "DateOfBirth, MonthOfBirth, YearOfBirth, "
        "lat, lon, parent_user_id, "
        "BirthHour, BirthMinute, MOBILE, Gender, query, consultation_mode"
        ") VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)"
    )
    values = (
        user_data.get("userId"),
        user_data.get("name"),
        user_data.get("dateOfBirth"),
        user_data.get("monthOfBirth"),
        user_data.get("yearOfBirth"),
        user_data.get("lat"),
        user_data.get("lon"),
        user_data.get("parentUserId"),
        user_data.get("birthHour"),
        user_data.get("birthMinute"),
        user_data.get("mobile"),
        user_data.get("gender"),
        user_data.get("query"),
        user_data.get("consultation_mode"),
    )
    conn = db_pool.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(query, values)
        conn.commit()
        return cursor.lastrowid
    finally:
        cursor.close()
        conn.close()


def find_by_parent_id(parent_user_id):
    query = "SELECT * FROM USER WHERE parent_user_id = %s"
    conn = db_pool.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(query, (parent_user_id,))
        return cursor.fetchall()
    finally:
        cursor.close()
        conn.close()


def find_all():
    conn = db_pool.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT * FROM USER")
        return cursor.fetchall()
    finally:
        cursor.close()
        conn.close()


def find_by_mobile(mobile):
    conn = db_pool.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT * FROM USER WHERE MOBILE = %s", (mobile,))
        return cursor.fetchall()
    finally:
        cursor.close()
        conn.close()


def find_by_id(user_id):
    """Return a single USER row (dict) or None — mirrors UserModel.findById."""
    conn = db_pool.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT * FROM USER WHERE UserId = %s", (user_id,))
        rows = cursor.fetchall()
        return rows[0] if rows else None
    finally:
        cursor.close()
        conn.close()


def find_by_email(email: str):
    conn = db_pool.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT * FROM USER WHERE email = %s LIMIT 1", (email,))
        return cursor.fetchone()
    finally:
        cursor.close()
        conn.close()


def find_by_google_uid(google_uid: str):
    conn = db_pool.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT * FROM USER WHERE google_uid = %s LIMIT 1", (google_uid,))
        return cursor.fetchone()
    finally:
        cursor.close()
        conn.close()


def create_google_user(data: dict) -> int:
    query = (
        "INSERT INTO USER (UserId, Name, email, google_uid, auth_provider) "
        "VALUES (%s, %s, %s, %s, %s)"
    )
    conn = db_pool.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(query, (
            data["userId"], data.get("name"), data["email"],
            data["google_uid"], "google",
        ))
        conn.commit()
        return cursor.lastrowid
    finally:
        cursor.close()
        conn.close()


def update_google_uid(user_id: str, google_uid: str) -> None:
    conn = db_pool.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "UPDATE USER SET google_uid = %s, auth_provider = 'google' WHERE UserId = %s",
            (google_uid, user_id),
        )
        conn.commit()
    finally:
        cursor.close()
        conn.close()


def update_mobile(user_id: str, mobile: str) -> None:
    conn = db_pool.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("UPDATE USER SET MOBILE = %s WHERE UserId = %s", (mobile, user_id))
        conn.commit()
    finally:
        cursor.close()
        conn.close()


def update_by_mobile(mobile, updated_data: dict):
    query = (
        "UPDATE USER SET "
        "Name = %s, "
        "DateOfBirth = %s, MonthOfBirth = %s, YearOfBirth = %s, "
        "lat = %s, lon = %s, parent_user_id = %s, "
        "BirthHour = %s, BirthMinute = %s, Gender = %s "
        "WHERE MOBILE = %s"
    )
    values = (
        updated_data.get("name"),
        updated_data.get("dateOfBirth"),
        updated_data.get("monthOfBirth"),
        updated_data.get("yearOfBirth"),
        updated_data.get("lat"),
        updated_data.get("lon"),
        updated_data.get("parentUserId"),
        updated_data.get("birthHour"),
        updated_data.get("birthMinute"),
        updated_data.get("gender"),
        mobile,
    )
    conn = db_pool.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(query, values)
        conn.commit()
        return cursor.rowcount
    finally:
        cursor.close()
        conn.close()
