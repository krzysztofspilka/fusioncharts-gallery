"use client";

/**
 * Lightweight client-side password gate for the whole app. NOT real security —
 * the check runs in the browser — it just keeps the demo behind a shared code.
 * When locked, the app (children) isn't rendered at all, so the static HTML for
 * every route is only this screen. A correct code is remembered in a cookie.
 */
import { useState, useSyncExternalStore, type ReactNode } from "react";

const COOKIE = "fc_access";
const TOKEN = "granted";
const PASSWORD = "8790";

const listeners = new Set<() => void>();

function isGranted(): boolean {
  return typeof document !== "undefined" && document.cookie.includes(`${COOKIE}=${TOKEN}`);
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function grant(): void {
  // 1-year cookie; client-side gate only.
  document.cookie = `${COOKIE}=${TOKEN}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
  listeners.forEach((l) => l());
}

export function Gate({ children }: { children: ReactNode }) {
  const granted =
    useSyncExternalStore(
      subscribe,
      () => (isGranted() ? "y" : "n"),
      () => "n",
    ) === "y";

  if (granted) return <>{children}</>;
  return <GateScreen />;
}

function GateScreen() {
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (value.trim() === PASSWORD) {
      grant();
    } else {
      setError(true);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-bg px-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm rounded-2xl border border-line bg-surface p-7 shadow-[var(--shadow-raised)]"
      >
        <div className="flex items-center gap-2.5">
          <span className="brand-mark grid h-9 w-9 place-items-center rounded-lg">
            <svg width="20" height="20" viewBox="0 0 32 32" fill="#fff" aria-hidden="true">
              <rect x="2" y="18" width="5.5" height="12" rx="1.6" />
              <rect x="9.5" y="11" width="5.5" height="19" rx="1.6" />
              <rect x="17" y="4" width="5.5" height="26" rx="1.6" />
              <rect x="24.5" y="22" width="5.5" height="8" rx="1.6" fill="#5fdcc0" />
            </svg>
          </span>
          <span className="text-base font-semibold tracking-tight text-ink">FusionCharts Demos</span>
        </div>

        <h1 className="mt-5 text-lg font-semibold text-ink">This demo is password protected</h1>
        <p className="mt-1.5 text-sm text-muted">Enter the access code to continue.</p>

        <label className="mt-5 block">
          <span className="sr-only">Access code</span>
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setError(false);
            }}
            placeholder="Access code"
            aria-label="Access code"
            aria-invalid={error}
            className="h-11 w-full rounded-xl border border-line bg-surface2 px-3.5 text-sm text-ink placeholder:text-dim focus:border-line-strong"
          />
        </label>

        {error && <p className="mt-2 text-sm text-[#ff6b6b]">Incorrect code — try again.</p>}

        <button
          type="submit"
          className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand text-sm font-semibold text-white transition hover:bg-brand2"
        >
          Unlock
        </button>
      </form>
    </div>
  );
}
