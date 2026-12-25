"use client";

import { useLibraryStore } from "@/lib/library/library-store";
import { usePlayerStore } from "@/lib/player/player-store";

export function useCurrentTrack() {
  const currentTrackId = usePlayerStore((state) => state.currentTrackId);
  return useLibraryStore((state) =>
    currentTrackId
      ? state.tracks.find((track) => track.id === currentTrackId) ?? null
      : null,
  );
}
