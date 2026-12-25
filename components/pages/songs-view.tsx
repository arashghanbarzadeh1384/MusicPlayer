"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { Music2, Play, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { TrackList } from "@/components/ui/track-list";
import { useLibraryStore } from "@/lib/library/library-store";
import { getTotalDuration } from "@/lib/library/selectors";
import { usePlayerStore } from "@/lib/player/player-store";
import type { Track } from "@/lib/types";
import { useUIStore } from "@/lib/ui/ui-store";
import { formatLongDuration, normalizeText } from "@/lib/utils";

type SortKey = "recent" | "title" | "artist" | "album" | "duration" | "plays";

const sortLabels: Record<SortKey, string> = {
  recent: "Recently added",
  title: "Title A–Z",
  artist: "Artist A–Z",
  album: "Album A–Z",
  duration: "Longest first",
  plays: "Most played",
};

function sortTracks(tracks: Track[], sort: SortKey): Track[] {
  const result = [...tracks];
  switch (sort) {
    case "title":
      return result.sort((a, b) => a.title.localeCompare(b.title));
    case "artist":
      return result.sort(
        (a, b) =>
          a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title),
      );
    case "album":
      return result.sort(
        (a, b) =>
          a.album.localeCompare(b.album) ||
          (a.trackNumber ?? 9999) - (b.trackNumber ?? 9999),
      );
    case "duration":
      return result.sort((a, b) => b.duration - a.duration);
    case "plays":
      return result.sort(
        (a, b) => b.playCount - a.playCount || b.addedAt - a.addedAt,
      );
    default:
      return result.sort((a, b) => b.addedAt - a.addedAt);
  }
}

export function SongsView() {
  const tracks = useLibraryStore((state) => state.tracks);
  const hydrated = useLibraryStore((state) => state.hydrated);
  const openImport = useUIStore((state) => state.openImport);
  const playContext = usePlayerStore((state) => state.playContext);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("recent");
  const deferredQuery = useDeferredValue(query);

  const visibleTracks = useMemo(() => {
    const needle = normalizeText(deferredQuery);
    const filtered = needle
      ? tracks.filter((track) =>
          [track.title, track.artist, track.album, track.genre ?? ""].some(
            (value) => normalizeText(value).includes(needle),
          ),
        )
      : tracks;
    return sortTracks(filtered, sort);
  }, [deferredQuery, sort, tracks]);

  if (!hydrated) return <PageSkeleton />;

  const ids = visibleTracks.map((track) => track.id);

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="Collection"
        title="All songs"
        description={
          tracks.length > 0
            ? `${tracks.length.toLocaleString()} tracks · ${formatLongDuration(
                getTotalDuration(tracks),
              )}`
            : "Every track in your private library."
        }
        actions={
          <>
            {tracks.length > 0 ? (
              <Button
                variant="secondary"
                onClick={() => void playContext(tracks.map((track) => track.id), 0)}
              >
                <Play size={15} fill="currentColor" />
                Play all
              </Button>
            ) : null}
            <Button onClick={() => openImport()}>
              <Plus size={15} />
              Import music
            </Button>
          </>
        }
      />

      {tracks.length === 0 ? (
        <EmptyState
          icon={Music2}
          title="No songs yet"
          description="Import audio files from your computer to build your library. Metadata and artwork are extracted automatically."
          action={
            <Button onClick={() => openImport()}>
              <Plus size={15} />
              Import music
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-faint)]"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter by title, artist, album, or genre…"
                aria-label="Filter songs"
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-sm text-[var(--text)] outline-none transition-colors placeholder:text-[var(--text-faint)] focus:border-[var(--accent)]"
              />
            </div>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
              aria-label="Sort songs"
              className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text-muted)] outline-none focus:border-[var(--accent)]"
            >
              {Object.entries(sortLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {visibleTracks.length === 0 ? (
            <EmptyState
              compact
              icon={Search}
              title="No matching songs"
              description="Try a different title, artist, album, or genre."
              action={
                <Button variant="secondary" size="sm" onClick={() => setQuery("")}>
                  Clear filter
                </Button>
              }
            />
          ) : (
            <div className="surface rounded-2xl p-1.5">
              <TrackList
                tracks={visibleTracks}
                contextIds={ids}
                showIndex
                showAlbum
                virtualize
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
