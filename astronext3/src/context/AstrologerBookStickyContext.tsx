'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type AstrologerBookStickySnapshot = {
  astrologerName: string;
  sessionPrice: string;
  duration: number;
  booking: boolean;
  onBook: () => void;
};

type AstrologerBookStickyContextValue = {
  snapshot: AstrologerBookStickySnapshot | null;
  publish: (snapshot: AstrologerBookStickySnapshot | null) => void;
};

const AstrologerBookStickyContext = createContext<AstrologerBookStickyContextValue | null>(null);

export function AstrologerBookStickyProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<AstrologerBookStickySnapshot | null>(null);
  const publish = useCallback((next: AstrologerBookStickySnapshot | null) => {
    setSnapshot(next);
  }, []);

  const value = useMemo(() => ({ snapshot, publish }), [snapshot, publish]);

  return (
    <AstrologerBookStickyContext.Provider value={value}>{children}</AstrologerBookStickyContext.Provider>
  );
}

export function useAstrologerBookSticky() {
  const ctx = useContext(AstrologerBookStickyContext);
  if (!ctx) {
    throw new Error('useAstrologerBookSticky must be used within AstrologerBookStickyProvider');
  }
  return ctx;
}
