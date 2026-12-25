"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  getArtworkRevision,
  getCachedArtworkUrl,
  loadArtworkUrl,
  subscribeArtworkCache,
} from "@/lib/media/artwork-cache";
import {
  playlistRepository,
  trackRepository,
} from "@/lib/library/repository";

export function useArtworkUrl(
  kind: "track" | "playlist",
  id: string | undefined,
  hasArtwork: boolean,
): string | null {
  const key = id ? `${kind}:${id}` : "";
  const revision = useSyncExternalStore(
    subscribeArtworkCache,
    () => getArtworkRevision(key),
    () => 0,
  );
  const [url, setUrl] = useState<string | null>(() =>
    key && hasArtwork ? getCachedArtworkUrl(key) : null,
  );

  useEffect(() => {
    if (!id || !hasArtwork) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUrl(null);
      return;
    }
    let active = true;
    const cached = getCachedArtworkUrl(key);
    if (cached) {
      setUrl(cached);
      return;
    }
    const loader =
      kind === "track"
        ? () => trackRepository.getArtworkBlob(id)
        : () => playlistRepository.getCoverBlob(id);
    void loadArtworkUrl(key, loader).then((nextUrl) => {
      if (active) setUrl(nextUrl);
    });
    return () => {
      active = false;
    };
  }, [hasArtwork, id, key, kind, revision]);

  return url;
}
