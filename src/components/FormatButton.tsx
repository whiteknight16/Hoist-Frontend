"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Download, Loader2, Music, Video } from "lucide-react";
import type { ApiErrorCode, VideoFormat } from "@/types/api";
import { ApiError } from "@/lib/api";
import { formatBytes } from "@/lib/format";

type ButtonState = "idle" | "downloading" | "success";

interface FormatButtonProps {
  format: VideoFormat;
  /** Performs the actual download + browser save. Rejects (often ApiError) on failure. */
  onDownload: (format: VideoFormat) => Promise<void>;
  onError: (code: ApiErrorCode) => void;
}

export default function FormatButton({
  format,
  onDownload,
  onError,
}: FormatButtonProps) {
  const [state, setState] = useState<ButtonState>("idle");
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimer.current) clearTimeout(flashTimer.current);
    };
  }, []);

  const isAudio = format.kind === "audio";
  const size = formatBytes(format.filesize_approx_bytes);
  const downloading = state === "downloading";

  async function handleClick() {
    if (downloading) return;
    setState("downloading");
    try {
      await onDownload(format);
      setState("success");
      flashTimer.current = setTimeout(() => setState("idle"), 2000);
    } catch (err) {
      setState("idle");
      const code =
        err instanceof ApiError ? err.code : ("EXTRACTION_FAILED" as ApiErrorCode);
      onError(code);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={downloading}
      aria-busy={downloading}
      className="group relative flex w-full items-center gap-3 overflow-hidden rounded-xl border border-white/10 bg-white/2 py-3 pl-3 pr-4 text-left transition-all hover:border-accent/40 hover:bg-white/5 disabled:cursor-wait"
    >
      {/* Accent stripe encodes kind: solid violet for video, hollow for audio. */}
      <span
        aria-hidden
        className={`absolute inset-y-0 left-0 w-1 ${
          isAudio ? "bg-accent/40" : "bg-accent"
        }`}
      />

      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/5 text-accent-bright">
        {isAudio ? (
          <Music className="size-4" aria-hidden />
        ) : (
          <Video className="size-4" aria-hidden />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-medium text-foreground">
            {format.label}
          </span>
          <span className="shrink-0 rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
            {format.ext}
          </span>
        </span>
        {size && (
          <span className="mt-0.5 block font-mono text-xs text-zinc-500">
            {size}
          </span>
        )}
      </span>

      {/* Trailing affordance reflects the per-button state. */}
      <span className="flex shrink-0 items-center gap-1.5 text-sm font-medium">
        {state === "idle" && (
          <Download className="size-4 text-zinc-500 transition-colors group-hover:text-accent-bright" aria-hidden />
        )}
        {downloading && (
          <>
            <Loader2 className="size-4 animate-spin text-accent-bright" aria-hidden />
            <span className="text-accent-bright">Downloading…</span>
          </>
        )}
        {state === "success" && (
          <span className="pv-pop flex items-center gap-1 text-emerald-400">
            <Check className="size-4" aria-hidden />
            Saved
          </span>
        )}
      </span>
    </button>
  );
}
