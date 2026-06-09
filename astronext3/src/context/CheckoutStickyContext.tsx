'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type CheckoutStickySnapshot = {
  total: number;
  delivery: number;
  submitting: boolean;
  submitError: string;
};

type CheckoutStickyContextValue = {
  snapshot: CheckoutStickySnapshot | null;
  publish: (snapshot: CheckoutStickySnapshot | null) => void;
};

const CheckoutStickyContext = createContext<CheckoutStickyContextValue | null>(null);

export function CheckoutStickyProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<CheckoutStickySnapshot | null>(null);
  const publish = useCallback((next: CheckoutStickySnapshot | null) => {
    setSnapshot(next);
  }, []);

  const value = useMemo(() => ({ snapshot, publish }), [snapshot, publish]);

  return (
    <CheckoutStickyContext.Provider value={value}>{children}</CheckoutStickyContext.Provider>
  );
}

export function useCheckoutSticky() {
  const ctx = useContext(CheckoutStickyContext);
  if (!ctx) {
    throw new Error('useCheckoutSticky must be used within CheckoutStickyProvider');
  }
  return ctx;
}
