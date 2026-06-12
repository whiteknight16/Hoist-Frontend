// Pure formatting helpers. No React, no side effects — trivially unit-testable.

/**
 * Render a duration as `mm:ss` (under an hour) or `h:mm:ss` (an hour or more).
 * Negative or non-finite input collapses to "0:00".
 */
export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return "0:00";

  const seconds = Math.floor(totalSeconds);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  const pad = (n: number) => n.toString().padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(secs)}`;
  }
  return `${minutes}:${pad(secs)}`;
}

/**
 * Human-readable byte size, e.g. `~50 MB`. Returns null for null/invalid input
 * so callers can simply hide the size when the backend doesn't provide one.
 */
export function formatBytes(bytes: number | null): string | null {
  if (bytes === null || !Number.isFinite(bytes) || bytes < 0) return null;
  if (bytes < 1) return "0 B";

  const units = ["B", "KB", "MB", "GB", "TB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const value = bytes / Math.pow(1024, exponent);

  // Whole numbers and large units read better without trailing decimals.
  const rounded =
    exponent === 0 || value >= 100
      ? Math.round(value)
      : Math.round(value * 10) / 10;

  return `~${rounded} ${units[exponent]}`;
}
