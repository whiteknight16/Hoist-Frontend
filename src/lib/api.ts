import type {
  ApiErrorCode,
  ApiErrorEnvelope,
  PlaylistInfo,
  VideoInfo,
} from "@/types/api";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/** Mock mode lets the whole UI be built and demoed before the backend exists. */
const MOCK = process.env.NEXT_PUBLIC_MOCK_API === "1";

/**
 * Typed error thrown by every function in this module. `code` drives the copy
 * shown in <ErrorBanner>; `status` is the HTTP status (0 for client/network).
 */
export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;

  constructor(code: ApiErrorCode, message: string, status = 0) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

const YT_HOSTS = ["youtube.com", "youtu.be"];

/**
 * True when the URL is a YouTube link carrying a non-empty `list=` param —
 * the signal that routes a submission into playlist mode instead of /api/info.
 */
export function isPlaylistUrl(raw: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return false;
  }
  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
  const isYouTube = YT_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  if (!isYouTube) return false;
  const list = parsed.searchParams.get("list");
  return Boolean(list && list.length > 0);
}

// --- Helpers ---------------------------------------------------------------

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Narrow an unknown JSON body to the error envelope and pull out a typed error. */
function toApiError(body: unknown, status: number): ApiError {
  const envelope = body as Partial<ApiErrorEnvelope> | null;
  const code = envelope?.error?.code;
  const message = envelope?.error?.message ?? "Request failed.";
  return new ApiError((code as ApiErrorCode) ?? "EXTRACTION_FAILED", message, status);
}

/**
 * Extract the filename from a Content-Disposition header, supporting both the
 * plain `filename="..."` and RFC 5987 `filename*=UTF-8''...` forms.
 */
function filenameFromContentDisposition(header: string | null): string | null {
  if (!header) return null;

  const star = /filename\*=(?:UTF-8'')?([^;]+)/i.exec(header);
  if (star?.[1]) {
    try {
      return decodeURIComponent(star[1].replace(/^["']|["']$/g, "").trim());
    } catch {
      /* fall through to the plain form */
    }
  }

  const plain = /filename="?([^"]+)"?/i.exec(header);
  if (plain?.[1]) return plain[1].trim();

  return null;
}

// --- Mock fixtures ---------------------------------------------------------

function mockInfo(url: string): VideoInfo {
  const isInstagram = /instagram\.com/i.test(url);
  return isInstagram
    ? {
        id: "Cabc123XyZ",
        title: "Golden hour on the rooftop — a very long caption that should clamp to two lines so we can verify the line-clamp styling works as intended",
        platform: "instagram",
        thumbnail:
          "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=1280&q=80",
        duration_seconds: 47,
        uploader: "rooftop.daily",
        formats: [
          { format_id: "ig-1080", label: "1080p MP4", kind: "video", ext: "mp4", resolution: "1080x1920", filesize_approx_bytes: 18874368 },
          { format_id: "ig-720", label: "720p MP4", kind: "video", ext: "mp4", resolution: "720x1280", filesize_approx_bytes: 9437184 },
          { format_id: "ig-audio", label: "Audio only (M4A)", kind: "audio", ext: "m4a", resolution: null, filesize_approx_bytes: 1048576 },
        ],
      }
    : {
        id: "dQw4w9WgXcQ",
        title: "Never Gonna Give You Up (Official Music Video) — Remastered 4K",
        platform: "youtube",
        thumbnail:
          "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1280&q=80",
        duration_seconds: 3812,
        uploader: "Rick Astley",
        formats: [
          { format_id: "best-2160", label: "2160p MP4", kind: "video", ext: "mp4", resolution: "3840x2160", filesize_approx_bytes: 524288000 },
          { format_id: "best-1080", label: "1080p MP4", kind: "video", ext: "mp4", resolution: "1920x1080", filesize_approx_bytes: 134217728 },
          { format_id: "best-720", label: "720p MP4", kind: "video", ext: "mp4", resolution: "1280x720", filesize_approx_bytes: 62914560 },
          { format_id: "audio-best", label: "Audio only (M4A)", kind: "audio", ext: "m4a", resolution: null, filesize_approx_bytes: 3145728 },
          { format_id: "audio-low", label: "Audio only (Opus)", kind: "audio", ext: "opus", resolution: null, filesize_approx_bytes: null },
        ],
      };
}

function mockPlaylist(): PlaylistInfo {
  const entries = Array.from({ length: 12 }, (_, i) => {
    const n = i + 1;
    return {
      video_id: `vid${n}`,
      url: `https://www.youtube.com/watch?v=vid${n}`,
      title: `Track ${n} — a reasonably long title to exercise truncation in the row layout`,
      uploader: "Lofi Channel",
      duration_seconds: 120 + n * 7,
      thumbnail:
        "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=320&q=60",
      unavailable: n === 4, // one private entry to exercise the disabled state
    };
  });
  return {
    id: "PLmock123",
    title: "Lo-fi beats to test the UI to",
    uploader: "Lofi Channel",
    total_count: 312,
    truncated: true,
    entries,
  };
}

/** In mock mode a `force-error=CODE` query lets us demo each error path (§8). */
function forcedErrorCode(url: string): ApiErrorCode | null {
  const match = /force-error=([A-Z_]+)/.exec(url);
  return (match?.[1] as ApiErrorCode) ?? null;
}

// --- Public API ------------------------------------------------------------

/**
 * Fetch video metadata + curated formats. Throws {@link ApiError} on any
 * non-2xx (parsed from the envelope) and on network failure (`code: NETWORK`).
 */
export async function getInfo(url: string): Promise<VideoInfo> {
  if (MOCK) {
    await sleep(800);
    const forced = forcedErrorCode(url);
    if (forced) {
      throw new ApiError(forced, `Mock forced error: ${forced}`, 400);
    }
    return mockInfo(url);
  }

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/api/info`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
  } catch {
    throw new ApiError("NETWORK", "Could not reach the Hoist server.");
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw toApiError(body, res.status);
  }

  return (await res.json()) as VideoInfo;
}

/**
 * Enumerate a YouTube playlist into selectable entries. Throws {@link ApiError}
 * on any non-2xx (parsed from the envelope) and on network failure.
 */
export async function getPlaylist(url: string): Promise<PlaylistInfo> {
  if (MOCK) {
    await sleep(800);
    const forced = forcedErrorCode(url);
    if (forced) {
      throw new ApiError(forced, `Mock forced error: ${forced}`, 400);
    }
    return mockPlaylist();
  }

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/api/playlist`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
  } catch {
    throw new ApiError("NETWORK", "Could not reach the Hoist server.");
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw toApiError(body, res.status);
  }

  return (await res.json()) as PlaylistInfo;
}

/**
 * Download a single format. Resolves with the file blob and the server-provided
 * filename (falling back to `hoist-download.<ext>` when the header is absent).
 */
export async function downloadFile(
  url: string,
  formatId: string,
  fallbackExt?: string,
): Promise<{ blob: Blob; filename: string }> {
  const fallback = `hoist-download${fallbackExt ? `.${fallbackExt}` : ""}`;

  if (MOCK) {
    await sleep(2000);
    const blob = new Blob(
      [`Hoist mock download\nurl: ${url}\nformat: ${formatId}\n`],
      { type: "text/plain" },
    );
    return { blob, filename: `hoist-mock-${formatId}.txt` };
  }

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/api/download`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, format_id: formatId }),
    });
  } catch {
    throw new ApiError("NETWORK", "Could not reach the Hoist server.");
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw toApiError(body, res.status);
  }

  const blob = await res.blob();
  const filename =
    filenameFromContentDisposition(res.headers.get("Content-Disposition")) ??
    fallback;

  return { blob, filename };
}
