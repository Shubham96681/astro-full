import { NextResponse } from 'next/server';

import type { CreateAddressPayload } from '@/lib/checkout';
import { getBackendApiBase } from '@/lib/backendUrl';
import {
  normalizePhone10,
  resolveAddressUserId,
  verifyGuestUserId,
} from '@/lib/server/requestAuth';
import { userIdFromPayload, verifyAccessToken } from '@/lib/server/jwtAuth';

function forwardAuth(request: Request): Record<string, string> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const auth = request.headers.get('authorization');
  if (auth) headers.Authorization = auth;
  return headers;
}

export async function GET(request: Request) {
  const auth = request.headers.get('authorization');
  const payload = await verifyAccessToken(auth);

  let backendUrl = `${getBackendApiBase()}/api/v1/addresses`;

  if (!payload) {
    const userId = await resolveAddressUserId(request);
    if (!userId) {
      return NextResponse.json({ detail: 'Authentication required' }, { status: 401 });
    }
    const phone10 = normalizePhone10(new URL(request.url).searchParams.get('phone'));
    if (!phone10) {
      return NextResponse.json({ detail: 'Phone required for guest access' }, { status: 401 });
    }
    const qs = new URLSearchParams({ user_id: userId, phone: phone10 });
    backendUrl += `?${qs.toString()}`;
  }

  try {
    const res = await fetch(backendUrl, { headers: forwardAuth(request) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        { detail: (data as { detail?: string }).detail ?? 'Could not load addresses' },
        { status: res.status >= 400 ? res.status : 502 },
      );
    }
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ detail: 'Address service unavailable' }, { status: 502 });
  }
}

export async function POST(request: Request) {
  const body = (await request.json()) as CreateAddressPayload & { phone?: string };

  const auth = request.headers.get('authorization');
  const payload = await verifyAccessToken(auth);
  let userId = payload ? userIdFromPayload(payload) : null;
  let phone10: string | null = null;

  if (!userId && body.user_id && body.phone) {
    phone10 = normalizePhone10(body.phone);
    if (phone10 && (await verifyGuestUserId(body.user_id, phone10))) {
      userId = body.user_id;
    }
  }

  if (!userId) {
    return NextResponse.json({ detail: 'Authentication required' }, { status: 401 });
  }

  const createPayload: CreateAddressPayload = {
    line1: body.line1,
    city: body.city,
    state: body.state,
    pincode: body.pincode,
    label: body.label,
    is_default: body.is_default,
  };

  const backendBody: Record<string, unknown> = { ...createPayload };
  if (!payload) {
    backendBody.user_id = userId;
    backendBody.phone = phone10;
  }

  try {
    const res = await fetch(`${getBackendApiBase()}/api/v1/addresses`, {
      method: 'POST',
      headers: {
        ...forwardAuth(request),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(backendBody),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        { detail: (data as { detail?: string }).detail ?? 'Could not save address' },
        { status: res.status >= 400 ? res.status : 502 },
      );
    }
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ detail: 'Address service unavailable' }, { status: 502 });
  }
}
