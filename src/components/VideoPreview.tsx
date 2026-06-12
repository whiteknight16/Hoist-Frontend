"use client";

import { Camera, Clock, Play, User } from "lucide-react";
import type { VideoInfo } from "@/types/api";
import { formatDuration } from "@/lib/format";

function PlatformBadge({ platform }: { platform: VideoInfo["platform"] }) {
  if (platform === "instagram") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-linear-to-tr from-amber-500 via-pink-600 to-purple-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
        <Camera className="size-3.5" aria-hidden />
        Instagram
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
      <Play className="size-3.5 fill-current" aria-hidden />
      YouTube
    </span>
  );
}

export default function VideoPreview({ info }: { info: VideoInfo }) {
  return (
    <article className="pv-rise overflow-hidden rounded-2xl border border-white/10 bg-white/3 backdrop-blur-sm">
      <div className="relative aspect-video w-full overflow-hidden bg-zinc-900">
        {/* Remote thumbnail hosts are arbitrary — use a plain <img>, not next/image. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={info.thumbnail}
          alt={info.title}
          className="size-full object-cover"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
        <div className="absolute left-3 top-3">
          <PlatformBadge platform={info.platform} />
        </div>
        <div className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-md bg-black/70 px-2 py-1 font-mono text-xs text-zinc-100 backdrop-blur-sm">
          <Clock className="size-3" aria-hidden />
          {formatDuration(info.duration_seconds)}
        </div>
      </div>

      <div className="space-y-2 p-4">
        <h2 className="line-clamp-2 text-balance text-lg font-semibold leading-snug tracking-tight">
          {info.title}
        </h2>
        <p className="flex items-center gap-1.5 text-sm text-zinc-400">
          <User className="size-3.5" aria-hidden />
          {info.uploader}
        </p>
      </div>
    </article>
  );
}
