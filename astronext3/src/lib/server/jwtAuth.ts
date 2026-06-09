import { jwtVerify, type JWTPayload } from 'jose';

import { getJwtSecret } from '@/lib/jwtSecret';

export type AccessTokenPayload = JWTPayload & {
  type?: string;
  role?: string;
  name?: string;
  email?: string;
  mobile?: string;
  has_mobile?: boolean;
};

function secret(): Uint8Array {
  return new TextEncoder().encode(getJwtSecret());
}

/** Verify app-issued access JWT (OTP login and email login when signed with JWT_SECRET). */
export async function verifyAccessToken(
  authorizationHeader: string | null,
): Promise<AccessTokenPayload | null> {
  if (!authorizationHeader?.startsWith('Bearer ')) return null;
  const token = authorizationHeader.slice(7).trim();
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret());
    // Accept both:
    // 1) New tokens with explicit { type: "access" }
    // 2) Legacy backend tokens that don't carry `type`
    if (typeof payload.type === 'string' && payload.type !== 'access') return null;
    return payload as AccessTokenPayload;
  } catch {
    return null;
  }
}

export function userIdFromPayload(payload: AccessTokenPayload): string | null {
  if (typeof payload.sub === 'string' && payload.sub) return payload.sub;
  return null;
}
