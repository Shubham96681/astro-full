"""User + health routes — ported from AstroNextAPI.

Source of truth: `src/modules/users/user.routes.js` + `user.controller.js`
and `src/routes/index.js` (health). Mounted under the `/api` prefix, exactly as
the Node app mounts these routes.

Design notes:
- Request bodies are read raw via `await request.json()` (no pydantic model) to
  reproduce Express's schemaless `req.body` behavior exactly — including support
  for WhatsApp keys containing slashes (e.g. "screen_0_AM_/_PM_4").
- The Node "extract user info" HTTP self-call (localhost:8000) is replaced by a
  direct in-process call to the existing `extract_personal_info` handler.
- Response envelopes / status codes are preserved per-endpoint, including the
  `{success, data}` envelope used only by getUserByMobile.
"""
import random
import time
from datetime import datetime

from fastapi import APIRouter, Query, Request
from fastapi.responses import JSONResponse

from app.modules.users import user_model
from app.api.routes.chat import extract_personal_info
from app.models.schemas import ExtractInfoRequest

router = APIRouter(prefix="/api")


def _generate_user_id() -> str:
    """Mirror Node: 'ASTR#' + (Date.now() + Math.floor(Math.random()*1000))."""
    unique_number = int(time.time() * 1000) + random.randint(0, 999)
    return f"ASTR#{unique_number}"


async def _create_user(data: dict) -> JSONResponse:
    """Core createUser logic (ported from UserController.createUser).

    Shared by POST /users/, /users/createUser and /users/createNewUser, matching
    the Node controller which re-enters createUser for the text/WhatsApp flows.
    """
    try:
        name = data.get("name")
        dob = data.get("dob")
        lat = data.get("lat")
        lon = data.get("lon")
        parent_user_id = data.get("parentUserId")
        birth_hour = data.get("birthHour")
        birth_minute = data.get("birthMinute")
        gender = data.get("gender")
        mobile = data.get("mobile")
        query = data.get("query")
        consultation_mode = data.get("consultation_mode")

        user_id = _generate_user_id()

        dob_parts = dob.split("/")
        if len(dob_parts) != 3:
            return JSONResponse(
                status_code=400,
                content={"status": "error",
                         "message": "Invalid dob format. Expected format: dd/mm/yyyy"},
            )

        try:
            date_of_birth = int(dob_parts[0])
            month_of_birth = int(dob_parts[1])
            year_of_birth = int(dob_parts[2])
        except (ValueError, TypeError):
            return JSONResponse(
                status_code=400,
                content={"status": "error",
                         "message": "Invalid date values extracted from dob"},
            )

        if (date_of_birth < 1 or date_of_birth > 31 or
                month_of_birth < 1 or month_of_birth > 12 or
                year_of_birth < 1900 or year_of_birth > datetime.now().year):
            return JSONResponse(
                status_code=400,
                content={"status": "error",
                         "message": "Invalid date values extracted from dob"},
            )

        trimmed_mobile = None
        if mobile:
            m = str(mobile)
            trimmed_mobile = m[2:] if len(m) > 2 else m

        user_data = {
            "userId": user_id,
            "name": name,
            "dateOfBirth": date_of_birth,
            "monthOfBirth": month_of_birth,
            "yearOfBirth": year_of_birth,
            "lat": lat,
            "lon": lon,
            "parentUserId": parent_user_id,
            "birthHour": birth_hour,
            "birthMinute": birth_minute,
            "gender": gender,
            "mobile": trimmed_mobile,
            "query": query,
            "consultation_mode": consultation_mode,
        }
        insert_id = user_model.create(user_data)

        return JSONResponse(
            status_code=201,
            content={
                "status": "success",
                "message": "User created successfully",
                "data": {"id": insert_id, **user_data},
            },
        )
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"status": "error", "message": str(e) or "Error creating user"},
        )


@router.get("/health")
async def health():
    return {"status": "ok"}


@router.post("/users/")
async def create_user(request: Request):
    data = await request.json()
    return await _create_user(data)


@router.post("/users/createUser")
async def create_user_from_text(request: Request):
    try:
        data = await request.json()
        text = data.get("text")
        location = data.get("location")
        mobile = data.get("mobile")

        if not text or not location or not mobile:
            return JSONResponse(
                status_code=400,
                content={"status": "error",
                         "message": "text, location, and mobile are required"},
            )

        combined_text = f"{text} {location}"
        extracted = await extract_personal_info(ExtractInfoRequest(text=combined_text))

        user_create_body = {
            "name": extracted.get("name"),
            "dob": extracted.get("dob"),
            "lat": extracted.get("latitude"),
            "lon": extracted.get("longitude"),
            "birthHour": extracted.get("birthHour"),
            "birthMinute": extracted.get("birthMinute"),
            "gender": extracted.get("gender"),
            "mobile": mobile,
            "query": extracted.get("query"),
        }
        return await _create_user(user_create_body)
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"status": "error",
                     "message": str(e) or "Error creating user from text"},
        )


@router.post("/users/createNewUser")
async def create_new_user(request: Request):
    try:
        data = await request.json()

        if not data.get("whatsapp_number") or not data.get("screen_0_Name_0"):
            return JSONResponse(
                status_code=400,
                content={"status": "error",
                         "message": "Missing required fields like whatsapp_number or name"},
            )

        reason = data.get("screen_0_Reason_of_Query_7")
        reason_str = ", ".join(reason) if isinstance(reason, list) else reason

        combined_text = (
            f"\n                Name: {data.get('screen_0_Name_0')}\n"
            f"                DOB: {data.get('screen_0_Date_of_Birth_1')}\n"
            f"                Time: {data.get('screen_0_Hour_of_Birth_2')}:"
            f"{data.get('screen_0_Minute_of_Birth_3')} {data.get('screen_0_AM_/_PM_4')}\n"
            f"                Gender: {data.get('screen_0_Gender_6')}\n"
            f"                Pincode: {data.get('screen_0_Place_of_Birth_5')}\n"
            f"                Reason: {reason_str}\n"
            f"                Consultation: {data.get('screen_0_Consultation_process_8')}\n            "
        )

        location = data.get("screen_0_Place_of_Birth_5") or ""  # noqa: F841 (parity)
        mobile = data.get("whatsapp_number")

        extracted = await extract_personal_info(ExtractInfoRequest(text=combined_text))

        user_create_body = {
            "name": extracted.get("name") or data.get("screen_0_Name_0"),
            "dob": extracted.get("dob") or data.get("screen_0_Date_of_Birth_1"),
            "lat": extracted.get("latitude"),
            "lon": extracted.get("longitude"),
            "birthHour": extracted.get("birthHour") or data.get("screen_0_Hour_of_Birth_2"),
            "birthMinute": extracted.get("birthMinute") or data.get("screen_0_Minute_of_Birth_3"),
            "gender": extracted.get("gender") or data.get("screen_0_Gender_6"),
            "mobile": mobile,
            "query": extracted.get("query") or data.get("screen_0_Reason_of_Query_7"),
            "consultation_mode": extracted.get("consultation_mode") or data.get("screen_0_Consultation_process_8"),
        }
        return await _create_user(user_create_body)
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"status": "error",
                     "message": str(e) or "Error creating new user"},
        )


@router.post("/users/createBasicUser")
async def create_basic_user(request: Request):
    try:
        data = await request.json()
        name = data.get("name")
        mobile = data.get("mobile")

        if not name or not mobile:
            return JSONResponse(
                status_code=400,
                content={"status": "error",
                         "message": "Name and mobile are required fields"},
            )

        m = str(mobile)
        trimmed_mobile = m[2:] if len(m) > 2 else m
        user_id = _generate_user_id()

        user_data = {
            "userId": user_id,
            "name": name,
            "mobile": trimmed_mobile,
            "dateOfBirth": None,
            "monthOfBirth": None,
            "yearOfBirth": None,
            "lat": None,
            "lon": None,
            "parentUserId": None,
            "birthHour": None,
            "birthMinute": None,
            "gender": None,
        }
        insert_id = user_model.create(user_data)

        return JSONResponse(
            status_code=201,
            content={
                "status": "success",
                "message": "Basic user created successfully",
                "data": {"id": insert_id, **user_data},
            },
        )
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"status": "error",
                     "message": str(e) or "Error creating basic user"},
        )


@router.put("/users/update-user")
async def update_user_by_mobile(request: Request):
    try:
        data = await request.json()
        mobile = data.get("mobile")
        name = data.get("name")
        dob = data.get("dob")
        latitude = data.get("latitude")
        longitude = data.get("longitude")
        birth_hour = data.get("birthHour")
        birth_minute = data.get("birthMinute")
        gender = data.get("gender")

        mobile = str(mobile)
        mobile = mobile[2:] if len(mobile) > 10 else mobile

        if not mobile:
            return JSONResponse(
                status_code=400,
                content={"status": "error",
                         "message": "Mobile number is required for updating user"},
            )

        existing_user = user_model.find_by_mobile(mobile)
        if not existing_user or len(existing_user) == 0:
            return JSONResponse(
                status_code=404,
                content={"status": "error",
                         "message": "User not found with the given mobile number"},
            )

        updated_data = {}
        if name:
            updated_data["name"] = name
        if dob:
            dob_parts = dob.split("/")
            if len(dob_parts) != 3:
                return JSONResponse(
                    status_code=400,
                    content={"status": "error",
                             "message": "Invalid dob format. Expected format: dd/mm/yyyy"},
                )
            updated_data["dateOfBirth"] = int(dob_parts[0])
            updated_data["monthOfBirth"] = int(dob_parts[1])
            updated_data["yearOfBirth"] = int(dob_parts[2])
        if latitude:
            updated_data["lat"] = latitude
        if longitude:
            updated_data["lon"] = longitude
        if birth_hour:
            updated_data["birthHour"] = birth_hour
        if birth_minute:
            updated_data["birthMinute"] = birth_minute
        if gender:
            updated_data["gender"] = gender

        affected = user_model.update_by_mobile(mobile, updated_data)
        if affected == 0:
            return JSONResponse(
                status_code=500,
                content={"status": "error", "message": "Failed to update user"},
            )

        return JSONResponse(
            status_code=200,
            content={
                "status": "success",
                "message": "User updated successfully",
                "data": {"mobile": mobile, **updated_data},
            },
        )
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"status": "error", "message": str(e) or "Error updating user"},
        )


@router.get("/users/getAllUser")
async def get_users_by_parent_id(parentUserId: str = Query(None)):
    try:
        if not parentUserId:
            return JSONResponse(
                status_code=400,
                content={"status": "error", "message": "parentUserId is required"},
            )

        users = user_model.find_by_parent_id(parentUserId)
        if len(users) == 0:
            return JSONResponse(
                status_code=404,
                content={"status": "error",
                         "message": "No users found for the given parent_user_id"},
            )

        return {
            "status": "success",
            "message": "Users retrieved successfully",
            "data": users,
        }
    except Exception:
        return JSONResponse(
            status_code=500,
            content={"status": "error", "message": "Internal Server Error"},
        )


@router.get("/users/")
async def get_users():
    try:
        users = user_model.find_all()
        return {
            "status": "success",
            "message": "Users retrieved successfully",
            "data": users,
        }
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"status": "error", "message": str(e) or "Error fetching users"},
        )


@router.get("/users/mobile")
async def get_user_by_mobile(mobile: str = Query(None)):
    try:
        if not mobile:
            return JSONResponse(
                status_code=400,
                content={"success": False, "message": "Mobile number is required"},
            )

        mobile = mobile[2:]
        user = user_model.find_by_mobile(mobile)
        if len(user) == 0:
            return JSONResponse(
                status_code=404,
                content={"success": False, "message": "User not found"},
            )

        return {"success": True, "data": user}
    except Exception:
        return JSONResponse(
            status_code=500,
            content={"success": False, "message": "Internal server error"},
        )
