// TypeScript mirrors of the FROZEN API contract (frotned.md §4).
// Keep these in lockstep with the backend — they are the wire format.

export type Platform = "youtube" | "instagram";

export type FormatKind = "video" | "audio";

/** One curated download option returned by /api/info. */
export interface VideoFormat {
  format_id: string;
  label: string;
  kind: FormatKind;
  ext: string;
  /** e.g. "1920x1080" — null for audio-only formats. */
  resolution: string | null;
  /** Approximate size in bytes — null when the backend can't estimate it. */
  filesize_approx_bytes: number | null;
}

/** Successful /api/info response. */
export interface VideoInfo {
  id: string;
  title: string;
  platform: Platform;
  thumbnail: string;
  duration_seconds: number;
  uploader: string;
  formats: VideoFormat[];
}

/** One entry in a playlist enumeration (/api/playlist). */
export interface PlaylistEntry {
  video_id: string;
  url: string;
  title: string;
  uploader: string | null;
  duration_seconds: number | null;
  thumbnail: string | null;
  /** Private/deleted entries — shown disabled, cannot be selected. */
  unavailable: boolean;
}

/** Successful /api/playlist response. */
export interface PlaylistInfo {
  id: string;
  title: string;
  uploader: string | null;
  /** Total entries in the playlist (may exceed entries.length when truncated). */
  total_count: number;
  truncated: boolean;
  entries: PlaylistEntry[];
}

/**
 * Error codes the UI maps to specific copy (§4.3). Anything outside this set
 * falls through to a generic message. NETWORK is synthesised client-side when
 * the request never reaches the backend.
 */
export type ApiErrorCode =
  | "INVALID_URL"
  | "UNSUPPORTED_URL"
  | "VIDEO_NOT_FOUND"
  | "LOGIN_REQUIRED"
  | "VIDEO_TOO_LONG"
  | "RATE_LIMITED"
  | "EXTRACTION_FAILED"
  | "EMPTY_PLAYLIST"
  | "NETWORK";

/** Shape of the error envelope: `{ "error": { code, message } }`. */
export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
  };
}
