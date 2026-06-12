"use client";

import { useMemo, useRef, useState } from "react";
import { Download, ListVideo, Loader2, Square } from "lucide-react";
import type { PlaylistInfo } from "@/types/api";
import PlaylistItem, { type ItemStatus } from "./PlaylistItem";

/** The playlist-wide quality menu. ids are the universal curated format ids. */
const PLAYLIST_QUALITIES = [
  { id: "best", label: "Best available (MP4)", ext: "mp4" },
  { id: "best-1080", label: "1080p (MP4)", ext: "mp4" },
  { id: "best-720", label: "720p (MP4)", ext: "mp4" },
  { id: "best-480", label: "480p (MP4)", ext: "mp4" },
  { id: "audio-best", label: "Audio only (M4A)", ext: "m4a" },
] as const;

interface PlaylistViewProps {
  playlist: PlaylistInfo;
  /** Downloads one video and saves it in the browser. Rejects on failure. */
  downloadOne: (url: string, formatId: string, ext: string) => Promise<void>;
}

export default function PlaylistView({ playlist, downloadOne }: PlaylistViewProps) {
  const selectable = useMemo(
    () => playlist.entries.filter((e) => !e.unavailable),
    [playlist.entries],
  );

  const [quality, setQuality] = useState<string>(PLAYLIST_QUALITIES[0].id);
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(selectable.map((e) => e.video_id)),
  );
  const [statuses, setStatuses] = useState<Record<string, ItemStatus>>({});
  const [running, setRunning] = useState(false);
  const stopRef = useRef(false);

  const failedCount = Object.values(statuses).filter((s) => s === "failed").length;
  const savedCount = Object.values(statuses).filter((s) => s === "saved").length;
  // Processed = finished either way; drives the in-progress counter so it keeps
  // advancing even when some downloads fail.
  const processedCount = savedCount + failedCount;

  function toggle(videoId: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(videoId)) next.delete(videoId);
      else next.add(videoId);
      return next;
    });
  }

  function selectAll() {
    setSelected(new Set(selectable.map((e) => e.video_id)));
  }
  function selectNone() {
    setSelected(new Set());
  }

  async function run(retryFailedOnly = false) {
    const ext =
      PLAYLIST_QUALITIES.find((q) => q.id === quality)?.ext ?? "mp4";
    const targets = selectable.filter(
      (e) =>
        selected.has(e.video_id) &&
        (!retryFailedOnly || statuses[e.video_id] === "failed"),
    );
    if (targets.length === 0) return;

    setRunning(true);
    stopRef.current = false;
    // Reset the targets to "queued" so a re-run reflects the new batch.
    setStatuses((prev) => {
      const next = { ...prev };
      for (const t of targets) next[t.video_id] = "queued";
      return next;
    });

    for (const entry of targets) {
      if (stopRef.current) break;
      setStatuses((prev) => ({ ...prev, [entry.video_id]: "downloading" }));
      try {
        await downloadOne(entry.url, quality, ext);
        setStatuses((prev) => ({ ...prev, [entry.video_id]: "saved" }));
      } catch {
        // A failed video never aborts the batch — mark it and continue.
        setStatuses((prev) => ({ ...prev, [entry.video_id]: "failed" }));
      }
    }
    setRunning(false);
  }

  const selectedCount = selected.size;

  return (
    <section aria-label="Playlist" className="pv-rise space-y-4">
      {/* Header */}
      <header className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-2.5 py-1 text-xs font-medium text-accent-bright">
          <ListVideo className="size-3.5" aria-hidden />
          Playlist
        </span>
        <h2 className="mt-2 text-balance text-xl font-semibold tracking-tight">
          {playlist.title}
        </h2>
        <p className="mt-1 font-mono text-xs text-zinc-500">
          {playlist.uploader ? `${playlist.uploader} · ` : ""}
          {playlist.entries.length} of {playlist.total_count} videos
        </p>
        {playlist.truncated && (
          <p className="mt-1 text-xs text-zinc-600">
            Showing the first {playlist.entries.length}. Hoist caps playlists to
            keep downloads manageable.
          </p>
        )}
      </header>

      {/* Selection controls */}
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-mono text-xs text-zinc-500">
          {selectedCount} selected
        </span>
        <span className="flex gap-2">
          <button
            type="button"
            onClick={selectAll}
            disabled={running}
            className="rounded-lg px-2.5 py-1 text-zinc-400 transition-colors hover:bg-white/5 hover:text-foreground disabled:opacity-50"
          >
            Select all
          </button>
          <button
            type="button"
            onClick={selectNone}
            disabled={running}
            className="rounded-lg px-2.5 py-1 text-zinc-400 transition-colors hover:bg-white/5 hover:text-foreground disabled:opacity-50"
          >
            Select none
          </button>
        </span>
      </div>

      {/* Items */}
      <div className="space-y-2">
        {playlist.entries.map((entry) => (
          <PlaylistItem
            key={entry.video_id}
            entry={entry}
            checked={selected.has(entry.video_id)}
            disabled={running}
            status={statuses[entry.video_id] ?? "idle"}
            onToggle={toggle}
          />
        ))}
      </div>

      {/* Sticky action bar */}
      <div className="sticky bottom-0 -mx-5 border-t border-white/10 bg-background/90 px-5 pt-3 backdrop-blur-md pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="sr-only" htmlFor="playlist-quality">
            Download quality
          </label>
          <select
            id="playlist-quality"
            value={quality}
            onChange={(e) => setQuality(e.target.value)}
            disabled={running}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-foreground focus:outline-none disabled:opacity-50 sm:w-48"
          >
            {PLAYLIST_QUALITIES.map((q) => (
              <option key={q.id} value={q.id} className="bg-zinc-900">
                {q.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => run(false)}
            disabled={running || selectedCount === 0}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-accent/20 transition-all hover:bg-accent-bright active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {running ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Downloading {Math.min(processedCount + 1, selectedCount)}…
              </>
            ) : (
              <>
                <Download className="size-4" aria-hidden />
                Download {selectedCount} selected
              </>
            )}
          </button>

          {running && (
            <button
              type="button"
              onClick={() => {
                stopRef.current = true;
              }}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:bg-white/5"
            >
              <Square className="size-4" aria-hidden />
              Stop
            </button>
          )}

          {!running && failedCount > 0 && (
            <button
              type="button"
              onClick={() => run(true)}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:bg-white/5"
            >
              Retry {failedCount} failed
            </button>
          )}
        </div>

        {(savedCount > 0 || failedCount > 0) && (
          <p className="mt-2 text-center font-mono text-xs text-zinc-500">
            {savedCount} saved
            {failedCount > 0 ? ` · ${failedCount} failed` : ""}
          </p>
        )}
      </div>
    </section>
  );
}
