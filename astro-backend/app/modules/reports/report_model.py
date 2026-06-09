"""Report data-access layer.

Ports the inline SQL from AstroNextAPI `report.controller.js` (saveReport,
checkReportExists, and the external_kundali_reports insert). Reuses the existing
`db_pool`. Tables (`reports`, `external_kundali_reports`) already exist in the
shared RDS schema — no DDL is performed.
"""
from app.core.db import db_pool


def save_report(user_id, report_type, report_link):
    """INSERT INTO reports (userId, reportType, reportLink). Re-raises on failure
    so callers behave like the Node controller (which lets saveReport errors bubble
    up to the request-level 500 handler)."""
    query = "INSERT INTO reports (userId, reportType, reportLink) VALUES (%s, %s, %s)"
    conn = db_pool.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(query, (user_id, report_type, report_link))
        conn.commit()
        print("Report saved successfully with ID:", cursor.lastrowid)
    except Exception as e:
        print("Error saving report:", str(e))
        raise
    finally:
        cursor.close()
        conn.close()


def check_report_exists(user_id, report_type):
    """Mirror of ReportController.checkReportExists (currently unused by routes,
    migrated for completeness)."""
    query = "SELECT COUNT(*) AS count FROM reports WHERE userId = %s AND reportType = %s"
    conn = db_pool.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(query, (user_id, report_type))
        result = cursor.fetchone()
        return result["count"] > 0
    finally:
        cursor.close()
        conn.close()


def save_external_report(source, full_name, birth_date, birth_time, birth_place,
                         report_type, external_api_response, pdf_url, status):
    query = (
        "INSERT INTO external_kundali_reports "
        "(source, full_name, birth_date, birth_time, birth_place, report_type, "
        "external_api_response, pdf_url, status) "
        "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)"
    )
    conn = db_pool.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(query, (
            source, full_name, birth_date, birth_time, birth_place,
            report_type, external_api_response, pdf_url, status,
        ))
        conn.commit()
        return cursor.lastrowid
    finally:
        cursor.close()
        conn.close()
