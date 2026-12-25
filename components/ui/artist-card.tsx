"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import { Artwork } from "@/components/ui/artwork";
import { usePlayerStore } from "@/lib/player/player-store";
import type { ArtistSummary } from "@/lib/types";

interface ArtistCardProps {
  artist: ArtistSummary;
  trackIds: string[];
}

export function ArtistCard({ artist, trackIds }: ArtistCardProps) {
  const playContext = usePlayerStore((state) => state.playContext);
  return (
    <Link
      href={`/artists?artist=${encodeURIComponent(artist.name)}`}
      className="group block min-w-0 text-center"
    >
      <div className="relative mx-auto w-full max-w-[190px]">
        <Artwork
          kind="track"
          id={artist.representativeTrackId}
          hasArtwork={artist.hasArtwork}
          alt={`${artist.name} artist image`}
          className="aspect-square w-full rounded-full transition-transform duration-500 group-hover:scale-[1.02]"
          iconSize={34}
        />
        <button
          type="button"
          aria-label={`Play ${artist.name}`}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void playContext(trackIds, 0);
          }}
          className="absolute bottom-2 right-2 z-10 grid h-10 w-10 translate-y-2 place-items-center rounded-full bg-[var(--accent)] text-[#0a0a0a] opacity-0 shadow-xl transition-all duration-300 hover:scale-105 group-hover:translate-y-0 group-hover:opacity-100"
        >
          <Play size={16} fill="currentColor" />
        </button>
      </div>
      <p className="mt-3 line-clamp-1 text-sm font-semibold text-[var(--text)]">
        {artist.name}
      </p>
      <p className="mt-1 text-[11px] text-[var(--text-faint)]">
        {artist.trackCount} {artist.trackCount === 1 ? "track" : "tracks"} ·{" "}
        {artist.albumCount} {artist.albumCount === 1 ? "album" : "albums"}
      </p>
    </Link>
  );
}
