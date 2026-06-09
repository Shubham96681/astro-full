"""User delivery addresses — /api/v1/addresses"""
from fastapi import APIRouter, Header, HTTPException, Query

from app.modules.addresses import address_model
from app.modules.auth import auth_service

router = APIRouter(prefix="/api/v1/addresses", tags=["Addresses"])


def _map_auth_error(exc: ValueError) -> HTTPException:
    msg = str(exc)
    if "does not match" in msg or "Invalid guest" in msg:
        return HTTPException(status_code=403, detail=msg)
    return HTTPException(status_code=401, detail=msg)


@router.get("")
async def list_addresses(
    authorization: str = Header(None),
    user_id: str | None = Query(None, min_length=1),
    phone: str | None = Query(None, min_length=10),
):
    """List saved addresses. JWT Bearer, or guest user_id + phone (verified in MySQL)."""
    try:
        uid = auth_service.resolve_address_user_id(
            authorization,
            user_id=user_id,
            phone=phone,
        )
    except ValueError as exc:
        raise _map_auth_error(exc) from exc

    try:
        return {"addresses": address_model.list_by_user_id(uid)}
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Could not load addresses: {exc}") from exc


@router.post("", status_code=201)
async def create_address(body: dict, authorization: str = Header(None)):
    try:
        uid = auth_service.resolve_address_user_id(
            authorization,
            user_id=str(body.get("user_id", "")).strip() or None,
            phone=str(body.get("phone", "")).strip() or None,
        )
    except ValueError as exc:
        raise _map_auth_error(exc) from exc

    line1 = str(body.get("line1", "")).strip()
    city = str(body.get("city", "")).strip()
    state = str(body.get("state", "")).strip()
    pincode = str(body.get("pincode", "")).strip()
    if not line1 or not city or not state or not pincode:
        raise HTTPException(
            status_code=400,
            detail="line1, city, state, and pincode are required",
        )
    if len(pincode) != 6 or not pincode.isdigit():
        raise HTTPException(status_code=400, detail="Valid 6-digit pincode required")
    try:
        return address_model.create({
            "user_id": uid,
            "label": body.get("label"),
            "line1": line1,
            "city": city,
            "state": state,
            "pincode": pincode,
            "is_default": bool(body.get("is_default")),
        })
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Could not save address: {exc}") from exc
