"use client";

import { AuthModal } from "./AuthModal";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

interface FavoritesValue {
  /** Product ids the signed-in customer has saved. */
  ids: ReadonlySet<number>;
  signedIn: boolean;
  /** Saves or removes a product. Guests get a sign-in pop-up first, then come back to this page. */
  toggle: (productId: number) => Promise<void>;
}

/** The heart a guest tapped, kept across the sign-in so it can be saved once they are back. */
const PENDING_KEY = "woodin_pending_favorite";

const FavoritesContext = createContext<FavoritesValue | null>(null);

async function post(productId: number, saved: boolean): Promise<number[] | "signed_out" | null> {
  try {
    const res = await fetch("/api/account/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, saved }),
    });
    if (res.status === 401) return "signed_out";
    if (!res.ok) return null;
    return ((await res.json()) as { ids: number[] }).ids;
  } catch {
    return null;
  }
}

/** Mirrors the customer's saved products so every heart on the page knows its state. */
export function FavoritesProvider({ children, authEnabled, siteKey }: { children: ReactNode; authEnabled: boolean; siteKey: string | null }) {
  const [ids, setIds] = useState<ReadonlySet<number>>(new Set());
  const [signedIn, setSignedIn] = useState(false);
  const [askSignIn, setAskSignIn] = useState(false);
  const [next, setNext] = useState("/");

  /** Raises the sign-in pop-up; the customer returns to this exact page after signing in. Read at click time, never while prerendering. */
  const requestSignIn = useCallback((productId: number) => {
    try {
      sessionStorage.setItem(PENDING_KEY, String(productId));
    } catch {}
    setNext(window.location.pathname + window.location.search);
    setAskSignIn(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/account/favorites", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { signedIn: boolean; ids: number[] } | null) => {
        if (cancelled || !d) return;
        setSignedIn(d.signedIn);
        setIds(new Set(d.ids));
        // Back from signing in with a heart waiting: save it now.
        if (d.signedIn) {
          let pending: number | null = null;
          try {
            pending = Number(sessionStorage.getItem(PENDING_KEY)) || null;
            sessionStorage.removeItem(PENDING_KEY);
          } catch {}
          if (pending && !d.ids.includes(pending)) {
            void post(pending, true).then((r) => {
              if (!cancelled && Array.isArray(r)) setIds(new Set(r));
            });
          }
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const toggle = useCallback(
    async (productId: number) => {
      if (!signedIn) {
        requestSignIn(productId);
        return;
      }
      const before = ids;
      const saved = !before.has(productId);
      // Optimistic: the heart flips at once, then settles to what the server says.
      const optimistic = new Set(before);
      if (saved) optimistic.add(productId);
      else optimistic.delete(productId);
      setIds(optimistic);

      const result = await post(productId, saved);
      if (result === "signed_out") {
        setSignedIn(false);
        setIds(new Set());
        requestSignIn(productId);
      } else if (result === null) {
        setIds(before); // could not save: put the heart back
      } else {
        setIds(new Set(result));
      }
    },
    [ids, signedIn, requestSignIn],
  );

  const value = useMemo(() => ({ ids, signedIn, toggle }), [ids, signedIn, toggle]);
  return (
    <FavoritesContext value={value}>
      {children}
      <AuthModal open={askSignIn} onClose={() => setAskSignIn(false)} enabled={authEnabled} siteKey={siteKey} next={next} />
    </FavoritesContext>
  );
}

export function useFavorites(): FavoritesValue {
  const v = useContext(FavoritesContext);
  if (!v) throw new Error("useFavorites must be used inside <FavoritesProvider>");
  return v;
}
