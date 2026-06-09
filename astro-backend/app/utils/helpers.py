from datetime import datetime, timedelta
from fastapi import HTTPException
import fitz
import io
import requests
import re
from app.core.aws import sessions_table, messages_table
import pymysql
from app.core.db import db_pool
from datetime import datetime, timedelta
import httpx

def get_current_time():
    return datetime.utcnow()  # ✅ Works fine

def get_time_minus_5_mins():
    return get_current_time() - timedelta(minutes=5)


def fetch_report_link(user_id):
    """Fetch the latest Pro report first, otherwise return Basic."""
    query = """
        SELECT reportLink 
        FROM reports 
        WHERE userId = %s AND reportType IN ('Basic', 'Pro') 
        ORDER BY 
            CASE 
                WHEN reportType = 'Pro' THEN 1 
                WHEN reportType = 'Basic' THEN 2 
            END, 
            id DESC 
        LIMIT 1;
    """
    conn = None
    try:
        conn = db_pool.get_connection()  # Get connection from pool
        cursor = conn.cursor()

        cursor.execute(query, (user_id,))
        result = cursor.fetchone()
        return result['reportLink'] if result else None  # Return the link or None if not found

    except pymysql.MySQLError as e:
        print(f"[Error] Database Query Failed: {e}")
        return None  # Handle gracefully

    finally:
        if conn:
            conn.close()  # Return connection to pool


def fetch_mini_report_link(user_id):
    """Fetch the latest Pro report first, otherwise return Basic."""
    query = """
        SELECT reportLink 
        FROM reports 
        WHERE userId = %s AND reportType IN ('Mini') 
        LIMIT 1;
    """
    conn = None
    try:
        conn = db_pool.get_connection()  # Get connection from pool
        cursor = conn.cursor()

        cursor.execute(query, (user_id,))
        result = cursor.fetchone()

        return result['reportLink'] if result else None  # Return the link or None if not found

    except pymysql.MySQLError as e:
        print(f"[Error] Database Query Failed: {e}")
        return None  # Handle gracefully

    finally:
        if conn:
            conn.close()  # Return connection to pool

def fetch_basic_report_link(user_id):
    """Fetch the latest Pro report first, otherwise return Basic."""
    query = """
        SELECT reportLink 
        FROM reports 
        WHERE userId = %s AND reportType IN ('Basic') 
        LIMIT 1;
    """
    conn = None
    try:
        conn = db_pool.get_connection()  # Get connection from pool
        cursor = conn.cursor()

        cursor.execute(query, (user_id,))
        result = cursor.fetchone()

        return result['reportLink'] if result else None  # Return the link or None if not found

    except pymysql.MySQLError as e:
        print(f"[Error] Database Query Failed: {e}")
        return None  # Handle gracefully

    finally:
        if conn:
            conn.close()

def fetch_detailed_report_link(user_id):
    """Fetch the latest Pro report first, otherwise return Basic."""
    query = """
        SELECT reportLink 
        FROM reports 
        WHERE userId = %s AND reportType IN ('Pro') 
        LIMIT 1;
    """
    conn = None
    try:
        conn = db_pool.get_connection()  # Get connection from pool
        cursor = conn.cursor()

        cursor.execute(query, (user_id,))
        result = cursor.fetchone()

        return result['reportLink'] if result else None  # Return the link or None if not found

    except pymysql.MySQLError as e:
        print(f"[Error] Database Query Failed: {e}")
        return None  # Handle gracefully

    finally:
        if conn:
            conn.close()


def fetch_report_content(report_link):
    """Fetch and extract text from a PDF available at an open URL."""
    try:
        # Fetch the PDF file from the open URL
        response = requests.get(report_link, timeout=10)
        response.raise_for_status()  # Raise error if request fails

        # Open the PDF directly from the response content
        text = ""
        with fitz.open(stream=io.BytesIO(response.content), filetype="pdf") as doc:
            for page in doc:
                text += page.get_text("text") + "\n"

        return text.strip() if text else None  # Return extracted text or None if empty

    except Exception as e:
        print(f"Error fetching or extracting PDF report: {e}")
        return None

def format_openai_response(response_text):
    """Ensure OpenAI's response is formatted as a proper numbered list and remove unnecessary new lines."""

    response_text = re.sub(r"\d+\.\s*", "", response_text)
    
    # Remove unnecessary symbols (\* or \\)
    response_text = re.sub(r"[\\*]", "", response_text)
    
    # Convert multiple spaces into a single space
    response_text = re.sub(r"\s+", " ", response_text)

    # Replace escaped new lines
    response_text = response_text.replace("\\n", "\n")

    # Ensure proper spacing after each number (fix cases like "1.Perform...")
    response_text = re.sub(r"(\d+)\.\s*", r"\1. ", response_text)

    # Convert bullet points (if OpenAI uses them) into numbered lists
    response_text = re.sub(r"[-*]\s+", lambda match: f"{match.start() + 1}. ", response_text)

    # If response does not contain any numbering, enforce a numbered list format
    if not re.search(r"\n\d+\.", response_text):
        items = response_text.split("\n")
        response_text = "\n".join([f"{i+1}. {item.strip()}" for i, item in enumerate(items) if item.strip()])

    # ✅ Convert `\n` into space to prevent JSON formatting issues
    response_text = response_text.replace("\n", " ")

    return response_text.strip()



def get_time_minus_24_hours():
    """Returns timestamp 24 hours ago."""
    return get_current_time() - timedelta(hours=24)

def count_user_messages_last_24_hours(user_id):
    """Counts how many messages the user has sent in the last 24 hours."""
    last_24_hours = get_time_minus_24_hours().isoformat()

    response = messages_table.query(
        IndexName="UserIndex",  # Ensure a GSI on `userId`
        KeyConditionExpression="userId = :uid AND #ts >= :time",
        ExpressionAttributeNames={"#ts": "timestamp"},  # Use alias for `timestamp`
        ExpressionAttributeValues={
            ":uid": user_id,
            ":time": last_24_hours,
        }
    )
    return len(response.get("Items", [])) 

def count_user_messages(user_id):
    """Counts total user messages for the user."""
    response = messages_table.query(
        IndexName="UserIndex",  # Ensure this Global Secondary Index (GSI) exists
        KeyConditionExpression="userId = :uid",
        ExpressionAttributeValues={":uid": user_id}
    )
    return len(response.get("Items", [])) 


def fetch_subscription_status(user_id: str):
    """Fetch the subscription details of the user."""
    today = datetime.now().strftime("%Y-%m-%d")
    conn = db_pool.get_connection()  # Get connection from pool
    cursor = conn.cursor()

    try:
        cursor.execute(
            "SELECT end_date FROM panditjee_subscriptions WHERE user_id = %s AND end_date >= %s",
            (user_id, today)
        )
        result = cursor.fetchone()  # ✅ Fetches one row

        cursor.close()
        conn.close()

        return result if result else None  # ✅ Ensures None is returned if no data found

    except Exception as e:
        cursor.close()
        conn.close()
        raise HTTPException(status_code=500, detail=str(e))


def fetch_user_details(user_id: str):
    """Fetch user details from the users table."""
    conn = db_pool.get_connection()
    cursor = conn.cursor(cursor=pymysql.cursors.DictCursor)  # ✅ Correct way

    try:
        cursor.execute(
            "SELECT Name, DateOfBirth, MonthOfBirth,YearOfBirth, BirthHour,BirthMinute,lat,lon,Gender FROM USER WHERE UserId = %s",
            (user_id,)
        )
        user = cursor.fetchone()
        cursor.close()
        conn.close()
        return user

    except Exception as e:
        cursor.close()
        conn.close()
        raise HTTPException(status_code=500, detail=f"Database Error: {str(e)}")



async def save_message_async(session_id, bot_response):
    messages_table.put_item(
        Item={
            "sessionId": session_id,
            "userId": "botResponse",
            "message": bot_response,
            "timestamp": get_current_time().isoformat(),
        }
    )

# Step 10: Update Session Timestamp Asynchronously
async def update_session_async(session_id):
    sessions_table.update_item(
        Key={"sessionId": session_id},
        UpdateExpression="set updatedAt = :time",
        ExpressionAttributeValues={":time": get_current_time().isoformat()},
    )

# --- Conflict C-1 (post-consolidation) -------------------------------------
# Originally these fired HTTP requests at the separate Node service on
# localhost:3000. After consolidating AstroNextAPI into this app, the report
# endpoints live in-process (app/api/routes/reports.py), so we call the report
# logic directly — no localhost:3000, no self-network hop. Same side effects
# (PDF generation + AiSensy delivery + saveReport), same fire-and-forget
# log-and-swallow behavior. The import is lazy to avoid a circular import
# (reports.py imports fetch_user_details from this module).
async def post_mini_report_request_async(user_id):
    try:
        from app.api.routes.reports import _generate_horoscope
        await _generate_horoscope("mini", user_id, None)
        print(f"Mini report triggered for user {user_id}")
    except Exception as e:
        print(f"Request failed for user {user_id}: {e}")

async def post_basic_report_request_async(user_id):
    try:
        from app.api.routes.reports import _generate_horoscope
        await _generate_horoscope("basic", user_id, None)
        print(f"Basic report triggered for user {user_id}")
    except Exception as e:
        print(f"Request failed for user {user_id}: {e}")

async def post_detailed_report_request_async(user_id):
    try:
        from app.api.routes.reports import _generate_horoscope
        await _generate_horoscope("pro", user_id, None)
        print(f"Detailed report triggered for user {user_id}")
    except Exception as e:
        print(f"Request failed for user {user_id}: {e}")
            

