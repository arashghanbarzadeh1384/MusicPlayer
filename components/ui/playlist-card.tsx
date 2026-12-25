"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import { Artwork } from "@/components/ui/artwork";
import { usePlayerStore } from "@/lib/player/player-store";
import { usePlaylistStore } from "@/lib/playlists/playlist-store";
import type { Playlist } from "@/lib/types";
import { formatLongDuration } from "@/lib/utils";

interface PlaylistCardProps {
  playlist: Playlist;
  trackCount: number;
  duration: number;
  href?: string;
}

export function PlaylistCard({
  playlist,
  trackCount,
  duration,
  href,
}: PlaylistCardProps) {
  const playContext = usePlayerStore((state) => state.playContext);
  const touch = usePlaylistStore((state) => state.touch);
  return (
    <Link
      href={href ?? `/playlists?id=${encodeURIComponent(playlist.id)}`}
      className="group block min-w-0"
    >
      <div className="relative">
        <Artwork
          kind="playlist"
          id={playlist.id}
          hasArtwork={playlist.hasCover}
          alt={`${playlist.name} playlist cover`}
          className="aspect-square w-full rounded-xl transition-transform duration-500 group-hover:scale-[1.015]"
          iconSize={34}
        />
        {playlist.trackIds.length > 0 ? (
          <button
            type="button"
            aria-label={`Play ${playlist.name}`}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              void touch(playlist.id);
              void playContext(playlist.trackIds, 0);
            }}
            className="absolute bottom-3 right-3 z-10 grid h-11 w-11 translate-y-2 place-items-center rounded-full bg-[var(--accent)] text-[#0a0a0a] opacity-0 shadow-xl transition-all duration-300 hover:scale-105 group-hover:translate-y-0 group-hover:opacity-100"
          >
            <Play size={17} fill="currentColor" />
          </button>
        ) : null}
      </div>
      <p className="mt-3 line-clamp-1 text-sm font-semibold text-[var(--text)]">
        {playlist.name}
      </p>
      <p className="mt-1 line-clamp-1 text-xs text-[var(--text-muted)]">
        {playlist.description || "Personal playlist"}
      </p>
      <p className="mt-1.5 text-[11px] text-[var(--text-faint)]">
        {trackCount} {trackCount === 1 ? "track" : "tracks"} ·{" "}
        {formatLongDuration(duration)}
      </p>
    </Link>
  );
}
