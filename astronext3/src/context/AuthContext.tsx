'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  clearSession,
  fetchMeRequest,
  getValidAccessToken,
  getStoredAccessToken,
  googleAuthRequest,
  logoutRequest,
  persistNewSession,
  sendOtpRequest,
  verifyOtpRequest,
  USER_KEY,
  type AuthUser,
} from '@/lib/auth';
import { fetchAddressesByUserId, type UserAddress } from '@/lib/checkout';
import { ApiError } from '@/lib/api';
import { getFirebaseAuth, getGoogleProvider } from '@/lib/firebase';
import { isTokenExpired, tokenExpiresInMs } from '@/lib/jwt';
import { signInWithPopup } from 'firebase/auth';

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  addresses: UserAddress[];
  addressesLoading: boolean;
  refreshAddresses: () => Promise<UserAddress[]>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<string | null>;
  sendOtp: (mobile: string) => Promise<void>;
  verifyOtp: (mobile: string, otp: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadAddresses = useCallback(
    async (me: AuthUser | null, accessToken: string | null): Promise<UserAddress[]> => {
      if (!me?.id) {
        setAddresses([]);
        return [];
      }
      setAddressesLoading(true);
      try {
        const list = await fetchAddressesByUserId(
          String(me.id),
          accessToken,
          me.mobile ?? null,
        );
        setAddresses(list);
        return list;
      } catch {
        setAddresses([]);
        return [];
      } finally {
        setAddressesLoading(false);
      }
    },
    [],
  );

  const refreshAddresses = useCallback(async () => {
    const access = token ?? (await getValidAccessToken());
    return loadAddresses(user, access);
  }, [loadAddresses, token, user]);

  const scheduleSessionCheck = useCallback((accessToken: string) => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    const ms = tokenExpiresInMs(accessToken);
    if (ms <= 0) return;
    const checkIn = Math.max(ms - 60_000, 10_000);
    refreshTimer.current = setTimeout(async () => {
      const next = await getValidAccessToken();
      if (next) {
        setToken(next);
        scheduleSessionCheck(next);
      } else {
        setToken(null);
        setUser(null);
        setAddresses([]);
      }
    }, checkIn);
  }, []);

  const refreshSession = useCallback(async () => {
    const access = await getValidAccessToken();
    if (!access) {
      setToken(null);
      setUser(null);
      setAddresses([]);
      return null;
    }
    setToken(access);
    try {
      const me = await fetchMeRequest(access);
      setUser(me);
      await loadAddresses(me, access);
      scheduleSessionCheck(access);
    } catch {
      clearSession();
      setToken(null);
      setUser(null);
      setAddresses([]);
      return null;
    }
    return access;
  }, [loadAddresses, scheduleSessionCheck]);

  const logout = useCallback(async () => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    const current = token;
    clearSession();
    setToken(null);
    setUser(null);
    setAddresses([]);
    if (current) await logoutRequest(current);
  }, [token]);

  useEffect(() => {
    let cancelled = false;

    const access = getStoredAccessToken();
    const stored = typeof window !== 'undefined' ? localStorage.getItem(USER_KEY) : null;
    let hydratedUser: AuthUser | null = null;
    if (stored && access) {
      try {
        hydratedUser = JSON.parse(stored) as AuthUser;
        setUser(hydratedUser);
      } catch {
        /* ignore */
      }
    }
    if (access && !isTokenExpired(access)) {
      setToken(access);
    }
    setIsLoading(false);

    (async () => {
      const validAccess = await getValidAccessToken();
      if (cancelled) return;
      if (!validAccess) {
        setToken(null);
        setUser(null);
        setAddresses([]);
        return;
      }
      setToken(validAccess);
      try {
        const me = await fetchMeRequest(validAccess);
        if (!cancelled) {
          setUser(me);
          await loadAddresses(me, validAccess);
          scheduleSessionCheck(validAccess);
        }
      } catch (err) {
        if (!cancelled && hydratedUser && validAccess) {
          await loadAddresses(hydratedUser, validAccess);
        } else if (!cancelled && err instanceof ApiError && err.status === 401) {
          clearSession();
          setToken(null);
          setUser(null);
          setAddresses([]);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    };
  }, [loadAddresses, scheduleSessionCheck]);

  const sendOtp = useCallback(async (mobile: string) => {
    await sendOtpRequest(mobile);
  }, []);

  const verifyOtp = useCallback(
    async (mobile: string, otp: string) => {
      const res = await verifyOtpRequest(mobile, otp);
      const me = persistNewSession(res);
      setToken(res.access_token);
      setUser(me);
      await loadAddresses(me, res.access_token);
      scheduleSessionCheck(res.access_token);
    },
    [loadAddresses, scheduleSessionCheck],
  );

  const loginWithGoogle = useCallback(async () => {
    const firebaseAuth = getFirebaseAuth();
    if (!firebaseAuth) {
      throw new ApiError('Google sign-in is not configured. Add NEXT_PUBLIC_FIREBASE_* to .env.local', 503);
    }
    const result = await signInWithPopup(firebaseAuth, getGoogleProvider());
    const idToken = await result.user.getIdToken();
    const res = await googleAuthRequest(idToken);
    const me = persistNewSession(res, result.user.displayName ?? undefined);
    setToken(res.access_token);
    setUser(me);
    await loadAddresses(me, res.access_token);
    scheduleSessionCheck(res.access_token);
  }, [loadAddresses, scheduleSessionCheck]);

  const value = useMemo(
    () => ({
      user,
      token,
      isLoading,
      addresses,
      addressesLoading,
      refreshAddresses,
      logout,
      refreshSession,
      sendOtp,
      verifyOtp,
      loginWithGoogle,
    }),
    [
      user,
      token,
      isLoading,
      addresses,
      addressesLoading,
      refreshAddresses,
      logout,
      refreshSession,
      sendOtp,
      verifyOtp,
      loginWithGoogle,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
