"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Clock3, Heart, Play, Plus, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { TrackList } from "@/components/ui/track-list";
import { useLibraryStore } from "@/lib/library/library-store";
import { usePlayerStore } from "@/lib/player/player-store";
import { useUIStore } from "@/lib/ui/ui-store";

type CollectionMode = "favorites" | "recent" | "most-played";

const config: Record<
  CollectionMode,
  {
    eyebrow: string;
    title: string;
    description: string;
    emptyTitle: string;
    emptyDescription: string;
    icon: typeof Heart;
    metaMode: "album" | "plays" | "lastPlayed";
  }
> = {
  favorites: {
    eyebrow: "Listening",
    title: "Favorites",
    description: "The tracks you have marked with a heart.",
    emptyTitle: "No favorites yet",
    emptyDescription:
      "Tap the heart beside any track to keep it close. Favorites stay in sync across your library.",
    icon: Heart,
    metaMode: "album",
  },
  recent: {
    eyebrow: "Listening",
    title: "Recently played",
    description: "A chronological record of the tracks you have played.",
    emptyTitle: "Nothing played yet",
    emptyDescription:
      "Start listening and your recent history will appear here automatically.",
    icon: Clock3,
    metaMode: "lastPlayed",
  },
  "most-played": {
    eyebrow: "Listening",
    title: "Most played",
    description: "The tracks you return to most often, ranked by play count.",
    emptyTitle: "No play history yet",
    emptyDescription:
      "Play a few tracks and your most-loved music will rise to the top.",
    icon: TrendingUp,
    metaMode: "plays",
  },
};

export function CollectionView({ mode }: { mode: CollectionMode }) {
  const tracks = useLibraryStore((state) => state.tracks);
  const hydrated = useLibraryStore((state) => state.hydrated);
  const openImport = useUIStore((state) => state.openImport);
  const playContext = usePlayerStore((state) => state.playContext);
  const copy = config[mode];

  const visibleTracks = useMemo(() => {
    if (mode === "favorites") {
      return tracks
        .filter((track) => track.favorite)
        .sort((a, b) => b.addedAt - a.addedAt);
    }
    if (mode === "recent") {
      return tracks
        .filter((track) => Boolean(track.lastPlayedAt))
        .sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0));
    }
    return tracks
      .filter((track) => track.playCount > 0)
      .sort((a, b) => b.playCount - a.playCount || b.addedAt - a.addedAt);
  }, [mode, tracks]);

  if (!hydrated) return <PageSkeleton />;

  if (tracks.length === 0) {
    return (
      <div className="fade-up">
        <PageHeader eyebrow={copy.eyebrow} title={copy.title} description={copy.description} />
        <EmptyState
          icon={copy.icon}
          title="Your library is empty"
          description="Import music to start building your listening history and favorites."
          action={
            <Button onClick={() => openImport()}>
              <Plus size={15} />
              Import music
            </Button>
          }
        />
      </div>
    );
  }

  const ids = visibleTracks.map((track) => track.id);

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
        actions={
          visibleTracks.length > 0 ? (
            <Button onClick={() => void playContext(ids, 0)}>
              <Play size={15} fill="currentColor" />
              Play all
            </Button>
          ) : null
        }
      />

      {visibleTracks.length === 0 ? (
        <EmptyState
          icon={copy.icon}
          title={copy.emptyTitle}
          description={copy.emptyDescription}
          action={
            <Link href="/songs">
              <Button variant="secondary">Browse all songs</Button>
            </Link>
          }
        />
      ) : (
        <div className="surface rounded-2xl p-1.5">
          <TrackList
            tracks={visibleTracks}
            contextIds={ids}
            showAlbum={mode === "favorites"}
            metaMode={copy.metaMode}
            virtualize
          />
        </div>
      )}
    </div>
  );
}
