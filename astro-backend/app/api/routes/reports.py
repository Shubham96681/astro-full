"""Report routes — ported from AstroNextAPI.

Source of truth: `src/modules/reports/report.routes.js` + `report.controller.js`.
Mounted under `/api/reports`, exactly as the Node app mounts them.

Design notes:
- The Node "extract matchmaking info" HTTP self-call (localhost:8000) is replaced
  by a direct in-process call to the existing `extract_matchmaking_info` handler.
- `_generate_horoscope` factors out the basic/mini/pro report flow so that the
  in-process report auto-trigger from `purchase-panditjee` (Conflict C-1) can call
  the exact same logic without an HTTP round-trip.
- External branding, hardcoded astrology payload fields, `BirthHour % 24`, AiSensy
  campaign names and `saveReport` calls are preserved verbatim.
"""
import json
from urllib.parse import urlencode

from fastapi import APIRouter, Query, Request
from fastapi.responses import JSONResponse

from app.modules.users import user_model
from app.modules.reports import report_model
from app.integrations import astrology_api, aisensy
from app.api.routes.chat import extract_matchmaking_info
from app.models.schemas import MatchMakingRequest

router = APIRouter(prefix="/api/reports")


# kind -> (astrologyapi endpoint, reportType, AiSensy campaign, document suffix,
#          success message, response key, error message)
REPORT_CONFIG = {
    "basic": ("basic_horoscope_pdf", "Basic", "BasicReportDelivery",
              "Basic report", "Basic report retrieved successfully",
              "ascendantReport", "Error creating report"),
    "mini": ("mini_horoscope_pdf", "Mini", "MiniReportDelivery",
             "Trial report", "Mini report retrieved successfully",
             "miniHoroscopeReport", "Error creating mini report"),
    "pro": ("pro_horoscope_pdf", "Pro", "DetailedReportDelivery1",
            "Detailed report", "Pro report retrieved successfully",
            "ascendantReport", "Error creating report"),
}


def _parse_float(value):
    """Mirror of JS parseFloat: numeric value or None (JS NaN -> JSON null)."""
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _hour_mod_24(value):
    """Mirror of JS `value % 24` with null coercing to 0."""
    try:
        return int(value) % 24
    except (TypeError, ValueError):
        return 0


def _build_horoscope_payload(user: dict, language) -> dict:
    return {
        "name": user.get("Name"),
        "day": user.get("DateOfBirth"),
        "month": user.get("MonthOfBirth"),
        "year": user.get("YearOfBirth"),
        "hour": _hour_mod_24(user.get("BirthHour")),
        "min": user.get("BirthMinute"),
        "lat": _parse_float(user.get("lat")),
        "lon": _parse_float(user.get("lon")),
        "tzone": 5.5,
        "gender": "male",
        "language": language,
        "place": "India",
        "chart_style": "NORTH_INDIAN",
        "footer_link": "astronext.ai",
        "logo_url": "https://astronext1.s3.ap-south-1.amazonaws.com/logo.svg",
        "company_name": "AstroNext.ai",
        "company_info": "AstroNext",
        "domain_url": "https://www.astronext.ai",
        "company_email": "astronexttech@gmail.com",
        "company_landline": "+91 97766 63222",
        "company_mobile": "+91 97766 63222",
    }


async def _generate_horoscope(kind: str, user_id, language) -> dict:
    """Run the basic/mini/pro report flow and return the success body dict.

    Side effects (identical to the Node controller, in the same order):
      1. Fetch user from MySQL USER.
      2. POST to AstrologyAPI for the PDF.
      3. Deliver the PDF via AiSensy WhatsApp.
      4. Persist the report row.
    Raises on failure so HTTP callers can map to the 500 envelope and the
    fire-and-forget trigger can log-and-swallow.
    """
    endpoint, report_type, campaign, doc_suffix, message, response_key, _ = REPORT_CONFIG[kind]

    user = user_model.find_by_id(user_id)
    if not user:
        raise ValueError(f"User {user_id} not found in database")
    payload = _build_horoscope_payload(user, language)

    api_data = await astrology_api.generate_pdf(endpoint, payload)
    report_link = api_data.get("pdf_url")

    await aisensy.send_document(
        user.get("MOBILE"), report_link, f"{user.get('Name')} {doc_suffix}", campaign,
    )
    report_model.save_report(user_id, report_type, report_link)

    return {"status": "success", "message": message, response_key: report_link}


async def _horoscope_route(kind: str, user_id, language) -> JSONResponse:
    error_message = REPORT_CONFIG[kind][6]
    try:
        body = await _generate_horoscope(kind, user_id, language)
        return JSONResponse(status_code=200, content=body)
    except Exception as e:
        print(f"[ERROR] {kind} report failed for user {user_id}: {str(e)}")
        import traceback
        traceback.print_exc()
        return JSONResponse(
            status_code=500,
            content={"status": "error", "message": str(e) or error_message},
        )


@router.post("/basic_report")
async def get_basic_report(user_id: str = Query(None), language: str = Query(None)):
    return await _horoscope_route("basic", user_id, language)


@router.post("/mini_report")
async def get_mini_report(user_id: str = Query(None), language: str = Query(None)):
    return await _horoscope_route("mini", user_id, language)


@router.post("/pro_report")
async def get_pro_report(user_id: str = Query(None), language: str = Query(None)):
    return await _horoscope_route("pro", user_id, language)


def _qs_stringify(data: dict) -> str:
    """Approximate qs.stringify for a flat dict: booleans become 'true'/'false',
    None becomes ''. Matches the matchmaking payload shape used by Node."""
    items = []
    for key, value in data.items():
        if isinstance(value, bool):
            value = "true" if value else "false"
        elif value is None:
            value = ""
        items.append((key, value))
    return urlencode(items)


@router.post("/match_making")
async def extract_matchmaking_info_route(request: Request):
    try:
        body = await request.json()

        mm_request = MatchMakingRequest(
            male_data=body.get("male_data"),
            female_data=body.get("female_data"),
            language=body.get("language"),
        )
        astrology_payload = await extract_matchmaking_info(mm_request)

        encoded_payload = _qs_stringify(astrology_payload)
        astrology_response = await astrology_api.match_making(encoded_payload)

        user = user_model.find_by_id(body.get("userId"))
        await aisensy.send_document(
            user.get("MOBILE"),
            astrology_response.get("pdf_url"),
            f"{astrology_payload.get('m_first_name')}_{astrology_payload.get('f_first_name')} Match Making R",
            "MatchMakingReportDelivery",
        )
        report_model.save_report(body.get("userId"), "MatchMaking ", astrology_response.get("pdf_url"))

        return {"status": "success", "astrologyPdfResponse": astrology_response}
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={
                "status": "error",
                "message": "Failed to generate matchmaking report",
                "details": str(e),
            },
        )


@router.post("/external/basic_report")
async def get_external_basic_report(request: Request):
    try:
        body = await request.json()

        required_fields = [
            "source", "name", "day", "month", "year", "hour", "min",
            "lat", "lon", "tzone", "gender", "language", "place",
            "chart_style", "footer_link", "logo_url",
            "company_name", "company_info", "domain_url",
            "company_email", "company_landline", "company_mobile",
        ]
        missing = [f for f in required_fields
                   if body.get(f) is None or body.get(f) == ""]
        if missing:
            return JSONResponse(
                status_code=400,
                content={"status": "error",
                         "message": f"Missing required fields: {', '.join(missing)}"},
            )

        payload = {
            "name": body.get("name"),
            "day": body.get("day"),
            "month": body.get("month"),
            "year": body.get("year"),
            "hour": _hour_mod_24(body.get("hour")),
            "min": body.get("min"),
            "lat": _parse_float(body.get("lat")),
            "lon": _parse_float(body.get("lon")),
            "tzone": body.get("tzone"),
            "gender": body.get("gender"),
            "language": body.get("language"),
            "place": body.get("place"),
            "chart_style": body.get("chart_style"),
            "footer_link": body.get("footer_link"),
            "logo_url": body.get("logo_url"),
            "company_name": body.get("company_name"),
            "company_info": body.get("company_info"),
            "domain_url": body.get("domain_url"),
            "company_email": body.get("company_email"),
            "company_landline": body.get("company_landline"),
            "company_mobile": body.get("company_mobile"),
        }

        api_data = await astrology_api.generate_pdf("basic_horoscope_pdf", payload)
        pdf_url = api_data.get("pdf_url")

        year = body.get("year")
        month = body.get("month")
        day = body.get("day")
        hour = body.get("hour")
        minute = body.get("min")
        birth_date = f"{year}-{str(month).rjust(2, '0')}-{str(day).rjust(2, '0')}"
        birth_time = f"{str(hour).rjust(2, '0')}:{str(minute).rjust(2, '0')}"

        report_model.save_external_report(
            body.get("source"), body.get("name"), birth_date, birth_time,
            body.get("place"), "basic", json.dumps(api_data), pdf_url, "completed",
        )

        return {
            "status": "success",
            "message": "Basic report generated successfully",
            "pdf_url": pdf_url,
        }
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"status": "error",
                     "message": str(e) or "Error generating basic report"},
        )
