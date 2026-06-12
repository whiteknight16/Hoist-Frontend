"use client";

import { useCallback, useReducer, useRef } from "react";
import { ArrowDownToLine } from "lucide-react";
import type { ApiErrorCode, PlaylistInfo, VideoFormat, VideoInfo } from "@/types/api";
import { ApiError, downloadFile, getInfo, getPlaylist, isPlaylistUrl } from "@/lib/api";
import UrlForm from "@/components/UrlForm";
import VideoPreview from "@/components/VideoPreview";
import FormatList from "@/components/FormatList";
import ErrorBanner from "@/components/ErrorBanner";
import PlaylistView from "@/components/PlaylistView";

// --- State machine (frotned.md §5.1) ---------------------------------------
// idle → fetching → preview → (per-format downloading handled in-button) → preview
// A YouTube URL with a list= param fetches into the `playlist` arm instead, where
// PlaylistView handles per-video selection and downloads.
// error overlays any state, is dismissible, and reverts to the last stable state.

type Status = "idle" | "fetching" | "preview" | "playlist";
type Kind = "video" | "playlist";

interface State {
  status: Status;
  info: VideoInfo | null;
  playlist: PlaylistInfo | null;
  url: string | null; // the URL backing the current preview (used for downloads)
  error: ApiErrorCode | null;
}

type Action =
  | { type: "submit"; url: string; kind: Kind }
  | { type: "info"; info: VideoInfo }
  | { type: "playlist"; playlist: PlaylistInfo }
  | { type: "error"; code: ApiErrorCode }
  | { type: "dismiss" };

const initialState: State = {
  status: "idle",
  info: null,
  playlist: null,
  url: null,
  error: null,
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "submit":
      // Fetching clears the OTHER mode's stale result so the UI can't show both.
      return {
        ...state,
        status: "fetching",
        url: action.url,
        error: null,
        info: action.kind === "playlist" ? null : state.info,
        playlist: action.kind === "video" ? null : state.playlist,
      };
    case "info":
      return { ...state, status: "preview", info: action.info, playlist: null, error: null };
    case "playlist":
      return { ...state, status: "playlist", playlist: action.playlist, info: null, error: null };
    case "error":
      // Revert to the last stable state.
      return {
        ...state,
        status: state.info ? "preview" : state.playlist ? "playlist" : "idle",
        error: action.code,
      };
    case "dismiss":
      return { ...state, error: null };
  }
}

// --- Browser download ------------------------------------------------------

function saveBlob(blob: Blob, filename: string) {
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}

export default function Home() {
  const [state, dispatch] = useReducer(reducer, initialState);
  // Guards against an out-of-order info response when a newer URL is submitted.
  const requestId = useRef(0);

  const handleSubmit = useCallback(async (url: string) => {
    const id = ++requestId.current;
    const playlistMode = isPlaylistUrl(url);
    dispatch({ type: "submit", url, kind: playlistMode ? "playlist" : "video" });
    try {
      if (playlistMode) {
        const playlist = await getPlaylist(url);
        if (id === requestId.current) dispatch({ type: "playlist", playlist });
      } else {
        const info = await getInfo(url);
        if (id === requestId.current) dispatch({ type: "info", info });
      }
    } catch (err) {
      if (id !== requestId.current) return;
      const code =
        err instanceof ApiError ? err.code : ("EXTRACTION_FAILED" as ApiErrorCode);
      dispatch({ type: "error", code });
    }
  }, []);

  const handleDownload = useCallback(
    async (format: VideoFormat) => {
      if (!state.url) {
        throw new ApiError("EXTRACTION_FAILED", "No source URL.");
      }
      const { blob, filename } = await downloadFile(
        state.url,
        format.format_id,
        format.ext,
      );
      saveBlob(blob, filename);
    },
    [state.url],
  );

  const downloadOne = useCallback(
    async (url: string, formatId: string, ext: string) => {
      const { blob, filename } = await downloadFile(url, formatId, ext);
      saveBlob(blob, filename);
    },
    [],
  );

  const showError = useCallback(
    (code: ApiErrorCode) => dispatch({ type: "error", code }),
    [],
  );

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))]">
      {/* The content column is vertically centered in the viewport and grows
          downward as results appear (the page scrolls when it overflows). */}
      <div className="flex flex-1 flex-col justify-center py-8">
        {/* Header / wordmark */}
        <header
          className="pv-rise flex flex-col items-center text-center"
          style={{ animationDelay: "0ms" }}
        >
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-white shadow-lg shadow-accent/30">
              <ArrowDownToLine className="size-5" aria-hidden />
            </span>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Hoist
            </h1>
          </div>
          <p className="mt-3 font-mono text-sm text-zinc-500">
            No ads. Just the file.
          </p>
        </header>

        {/* Form */}
        <div className="pv-rise mt-8 sm:mt-10" style={{ animationDelay: "90ms" }}>
          <UrlForm
            isFetching={state.status === "fetching"}
            onSubmit={handleSubmit}
            onValidationError={showError}
          />
        </div>

        {/* Error banner */}
        {state.error && (
          <div className="mt-4">
            <ErrorBanner
              code={state.error}
              onDismiss={() => dispatch({ type: "dismiss" })}
            />
          </div>
        )}

        {/* Result area */}
        <div className="mt-6 space-y-4">
          {state.status === "fetching" && <PreviewSkeleton />}

          {state.status === "preview" && state.info && (
            <>
              <VideoPreview info={state.info} />
              <FormatList
                formats={state.info.formats}
                onDownload={handleDownload}
                onError={showError}
              />
            </>
          )}

          {state.status === "playlist" && state.playlist && (
            <PlaylistView
              key={state.playlist.id}
              playlist={state.playlist}
              downloadOne={downloadOne}
            />
          )}

          {state.status === "idle" && !state.error && <EmptyHint />}
        </div>
      </div>

      <footer className="pt-10 text-center font-mono text-xs text-zinc-700">
        Personal use · runs entirely in your browser
      </footer>
    </main>
  );
}

// --- Local presentational helpers ------------------------------------------

function EmptyHint() {
  return (
    <p className="pv-rise pt-6 text-center text-sm text-zinc-600">
      Paste a link above to grab the video.
    </p>
  );
}

/** Pulsing placeholder shown while metadata loads — matches preview layout
 *  to avoid layout shift on the skeleton → preview swap (§8). */
function PreviewSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/3">
      <div className="pv-skeleton aspect-video w-full" />
      <div className="space-y-3 p-4">
        <div className="pv-skeleton h-5 w-4/5 rounded" />
        <div className="pv-skeleton h-5 w-3/5 rounded" />
        <div className="pv-skeleton h-4 w-1/3 rounded" />
      </div>
    </div>
  );
}
