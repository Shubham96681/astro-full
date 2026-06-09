import { NextResponse } from 'next/server';

import { getBackendApiBase } from '@/lib/backendUrl';
import { userIdFromPayload, verifyAccessToken } from '@/lib/server/jwtAuth';

export async function GET(request: Request) {
  const auth = request.headers.get('authorization');
  if (!auth) {
    return NextResponse.json({ detail: 'Not authenticated' }, { status: 401 });
  }

  try {
    const res = await fetch(`${getBackendApiBase()}/api/v1/auth/me`, {
      headers: { Authorization: auth, Accept: 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data, { status: res.status });
    }
  } catch {
    /* local JWT fallback */
  }

  const payload = await verifyAccessToken(auth);
  const userId = payload ? userIdFromPayload(payload) : null;
  if (!payload || !userId) {
    return NextResponse.json({ detail: 'Not authenticated' }, { status: 401 });
  }

  const phone10 =
    typeof payload.mobile === 'string'
      ? payload.mobile.replace(/\D/g, '').slice(-10)
      : userId.startsWith('phone_')
        ? userId.slice(6)
        : undefined;

  return NextResponse.json({
    id: userId,
    email: typeof payload.email === 'string' ? payload.email : '',
    name: typeof payload.name === 'string' ? payload.name : 'User',
    role: typeof payload.role === 'string' ? payload.role : 'customer',
    has_mobile: payload.has_mobile === true || Boolean(phone10),
    mobile: phone10,
  });
}
