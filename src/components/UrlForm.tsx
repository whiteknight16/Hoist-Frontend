"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { ClipboardPaste, Download, Loader2 } from "lucide-react";
import type { ApiErrorCode } from "@/types/api";

const ALLOWED_HOSTS = ["youtube.com", "youtu.be", "instagram.com"];

// Read a client-only browser capability without a hydration mismatch: the
// server snapshot is always false, the client snapshot reflects real support.
const noopSubscribe = () => () => {};
function useClipboardSupport(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator !== "undefined" &&
      typeof navigator.clipboard?.readText === "function",
    () => false,
  );
}

/**
 * Client-side pre-validation so obviously-bad links never hit the API.
 * Returns the error code to show, or null when the URL looks downloadable.
 */
export function validateUrl(raw: string): ApiErrorCode | null {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return "INVALID_URL";
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return "INVALID_URL";
  }

  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
  const supported = ALLOWED_HOSTS.some(
    (h) => host === h || host.endsWith(`.${h}`),
  );
  return supported ? null : "UNSUPPORTED_URL";
}

interface UrlFormProps {
  isFetching: boolean;
  onSubmit: (url: string) => void;
  onValidationError: (code: ApiErrorCode) => void;
}

export default function UrlForm({
  isFetching,
  onSubmit,
  onValidationError,
}: UrlFormProps) {
  const [value, setValue] = useState("");
  const canPaste = useClipboardSupport();
  const inputId = useId();

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setValue(text.trim());
    } catch {
      /* permission denied — user can still type/paste manually */
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const url = value.trim();
    if (!url) return;

    const error = validateUrl(url);
    if (error) {
      onValidationError(error);
      return;
    }
    onSubmit(url);
  }

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <label htmlFor={inputId} className="sr-only">
        YouTube or Instagram link
      </label>

      <div className="group flex flex-col gap-2 rounded-2xl border border-white/10 bg-white/3 p-2 backdrop-blur-sm transition-colors focus-within:border-accent/60 sm:flex-row sm:items-center">
        <input
          id={inputId}
          type="url"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={isFetching}
          placeholder="Paste a YouTube or Instagram link…"
          className="min-w-0 flex-1 bg-transparent px-3 py-2.5 font-mono text-sm text-foreground placeholder:text-zinc-500 focus:outline-none disabled:opacity-50 sm:text-base"
        />

        <div className="flex shrink-0 gap-2">
          {canPaste && (
            <button
              type="button"
              onClick={handlePaste}
              disabled={isFetching}
              title="Paste from clipboard"
              className="flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-400 transition-colors hover:bg-white/5 hover:text-foreground disabled:opacity-50"
            >
              <ClipboardPaste className="size-4" aria-hidden />
              <span className="hidden sm:inline">Paste</span>
            </button>
          )}

          <button
            type="submit"
            disabled={isFetching}
            aria-busy={isFetching}
            className="flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-accent/20 transition-all hover:bg-accent-bright hover:shadow-accent/30 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isFetching ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Fetching…
              </>
            ) : (
              <>
                <Download className="size-4" aria-hidden />
                Fetch
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
