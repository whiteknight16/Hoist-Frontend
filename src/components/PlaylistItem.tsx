"use client";

import { Ban, Check, Loader2 } from "lucide-react";
import type { PlaylistEntry } from "@/types/api";
import { formatDuration } from "@/lib/format";

/** Per-row download lifecycle. `idle` rows show only their checkbox. */
export type ItemStatus = "idle" | "queued" | "downloading" | "saved" | "failed";

interface PlaylistItemProps {
  entry: PlaylistEntry;
  checked: boolean;
  /** Disabled while a batch runs, or when the entry is unavailable. */
  disabled: boolean;
  status: ItemStatus;
  onToggle: (videoId: string) => void;
}

export default function PlaylistItem({
  entry,
  checked,
  disabled,
  status,
  onToggle,
}: PlaylistItemProps) {
  const unavailable = entry.unavailable;
  const duration =
    entry.duration_seconds != null ? formatDuration(entry.duration_seconds) : null;

  return (
    <label
      aria-disabled={unavailable}
      className={`flex items-center gap-3 rounded-xl border border-white/10 bg-white/2 p-2.5 transition-colors ${
        unavailable
          ? "opacity-50"
          : "cursor-pointer hover:border-accent/40 hover:bg-white/5"
      } ${checked && !unavailable ? "border-accent/40 bg-white/5" : ""}`}
    >
      <input
        type="checkbox"
        className="size-5 shrink-0 accent-accent"
        checked={checked}
        disabled={disabled || unavailable}
        onChange={() => onToggle(entry.video_id)}
      />

      <span className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-md bg-zinc-900">
        {entry.thumbnail && (
          // Remote thumbnail hosts are arbitrary — plain <img>, not next/image.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={entry.thumbnail}
            alt=""
            className="size-full object-cover"
            loading="lazy"
          />
        )}
        {duration && (
          <span className="absolute bottom-0.5 right-0.5 rounded bg-black/70 px-1 font-mono text-[10px] text-zinc-100">
            {duration}
          </span>
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-sm font-medium text-foreground">
          {entry.title}
        </span>
        {entry.uploader && (
          <span className="mt-0.5 block truncate text-xs text-zinc-500">
            {entry.uploader}
          </span>
        )}
      </span>

      <span className="flex shrink-0 items-center gap-1.5 text-xs font-medium">
        {unavailable && (
          <span className="flex items-center gap-1 text-zinc-500">
            <Ban className="size-3.5" aria-hidden />
            Unavailable
          </span>
        )}
        {!unavailable && status === "queued" && (
          <span className="text-zinc-500">Queued</span>
        )}
        {!unavailable && status === "downloading" && (
          <span className="flex items-center gap-1 text-accent-bright">
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
            Downloading…
          </span>
        )}
        {!unavailable && status === "saved" && (
          <span className="flex items-center gap-1 text-emerald-400">
            <Check className="size-3.5" aria-hidden />
            Saved
          </span>
        )}
        {!unavailable && status === "failed" && (
          <span className="text-red-400">Failed</span>
        )}
      </span>
    </label>
  );
}
