"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { CloseIcon } from "@/components/ui/icons";
import { LoginForm, type AuthMode } from "./LoginForm";

/**
 * Sign in / create account as a pop-up over the current page. A native modal <dialog>: the browser traps
 * focus, handles Esc and keeps the page behind inert. After signing in the customer lands back on `next`.
 */
export function AuthModal({ open, onClose, enabled, siteKey, next }: { open: boolean; onClose: () => void; enabled: boolean; siteKey: string | null; next: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<AuthMode>("login");

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="auth-modal-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose(); // a click on the dimmed backdrop
      }}
      className="m-auto max-h-[92dvh] w-[min(520px,calc(100vw-24px))] overflow-y-auto border-0 bg-ivory p-0 text-ink shadow-2xl backdrop:bg-ink/60"
    >
      {open ? (
        <div className="relative px-6 pb-8 pt-12 sm:px-10">
          <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center border-0 bg-transparent text-brown">
            <CloseIcon size={18} />
          </button>
          <Suspense fallback={null}>
            <LoginForm enabled={enabled} siteKey={siteKey} mode={mode} onModeChange={setMode} next={next} modal />
          </Suspense>
        </div>
      ) : null}
    </dialog>
  );
}
