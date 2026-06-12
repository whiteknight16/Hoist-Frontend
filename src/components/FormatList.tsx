"use client";

import type { ApiErrorCode, VideoFormat } from "@/types/api";
import FormatButton from "./FormatButton";

interface FormatListProps {
  formats: VideoFormat[];
  onDownload: (format: VideoFormat) => Promise<void>;
  onError: (code: ApiErrorCode) => void;
}

export default function FormatList({
  formats,
  onDownload,
  onError,
}: FormatListProps) {
  const video = formats.filter((f) => f.kind === "video");
  const audio = formats.filter((f) => f.kind === "audio");

  return (
    <section
      aria-label="Download options"
      className="pv-rise space-y-2"
      style={{ animationDelay: "60ms" }}
    >
      {video.map((f) => (
        <FormatButton
          key={f.format_id}
          format={f}
          onDownload={onDownload}
          onError={onError}
        />
      ))}

      {video.length > 0 && audio.length > 0 && (
        <div className="flex items-center gap-3 py-1">
          <span className="h-px flex-1 bg-white/10" />
          <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-600">
            Audio only
          </span>
          <span className="h-px flex-1 bg-white/10" />
        </div>
      )}

      {audio.map((f) => (
        <FormatButton
          key={f.format_id}
          format={f}
          onDownload={onDownload}
          onError={onError}
        />
      ))}
    </section>
  );
}
