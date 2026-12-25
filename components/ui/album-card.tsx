"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import { Artwork } from "@/components/ui/artwork";
import { usePlayerStore } from "@/lib/player/player-store";
import type { AlbumSummary } from "@/lib/types";
import { formatLongDuration } from "@/lib/utils";

interface AlbumCardProps {
  album: AlbumSummary;
  trackIds: string[];
}

export function AlbumCard({ album, trackIds }: AlbumCardProps) {
  const playContext = usePlayerStore((state) => state.playContext);
  return (
    <Link
      href={`/albums?album=${encodeURIComponent(album.key)}`}
      className="group block min-w-0"
    >
      <div className="relative">
        <Artwork
          kind="track"
          id={album.representativeTrackId}
          hasArtwork={album.hasArtwork}
          alt={`${album.name} album artwork`}
          className="aspect-square w-full rounded-xl transition-transform duration-500 group-hover:scale-[1.015]"
          iconSize={34}
        />
        <button
          type="button"
          aria-label={`Play ${album.name}`}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void playContext(trackIds, 0);
          }}
          className="absolute bottom-3 right-3 z-10 grid h-11 w-11 translate-y-2 place-items-center rounded-full bg-[var(--accent)] text-[#0a0a0a] opacity-0 shadow-xl transition-all duration-300 hover:scale-105 group-hover:translate-y-0 group-hover:opacity-100"
        >
          <Play size={17} fill="currentColor" />
        </button>
      </div>
      <p className="mt-3 line-clamp-1 text-sm font-semibold text-[var(--text)]">
        {album.name}
      </p>
      <p className="mt-1 line-clamp-1 text-xs text-[var(--text-muted)]">
        {album.artist}
      </p>
      <p className="mt-1.5 text-[11px] text-[var(--text-faint)]">
        {album.trackCount} {album.trackCount === 1 ? "track" : "tracks"} ·{" "}
        {formatLongDuration(album.duration)}
      </p>
    </Link>
  );
}
