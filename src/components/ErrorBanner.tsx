"use client";

import { AlertTriangle, X } from "lucide-react";
import type { ApiErrorCode } from "@/types/api";

/** Maps every code the UI handles to its specific copy (frotned.md §4.3). */
const ERROR_COPY: Record<ApiErrorCode, string> = {
  INVALID_URL: "That doesn't look like a valid link.",
  UNSUPPORTED_URL: "Only YouTube and Instagram links are supported.",
  VIDEO_NOT_FOUND:
    "This video is unavailable — it may be private or deleted.",
  LOGIN_REQUIRED:
    "This Instagram post needs a logged-in session. Configure cookies on the server.",
  VIDEO_TOO_LONG: "This video is too long to download.",
  RATE_LIMITED:
    "The platform is throttling requests. Try again in a few minutes.",
  EXTRACTION_FAILED:
    "Couldn't process this video. Try again, or update yt-dlp on the server.",
  EMPTY_PLAYLIST: "This playlist has no downloadable entries.",
  NETWORK: "Can't reach the Hoist server. Is the backend running?",
};

const GENERIC = "Something went wrong. Please try again.";

export function messageForCode(code: string): string {
  return ERROR_COPY[code as ApiErrorCode] ?? GENERIC;
}

interface ErrorBannerProps {
  code: string;
  onDismiss: () => void;
}

export default function ErrorBanner({ code, onDismiss }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="pv-rise flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200 backdrop-blur-sm"
    >
      <AlertTriangle
        className="mt-0.5 size-4 shrink-0 text-red-400"
        aria-hidden
      />
      <p className="flex-1 leading-relaxed">{messageForCode(code)}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss error"
        className="shrink-0 rounded-md p-0.5 text-red-300/70 transition-colors hover:text-red-100"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
