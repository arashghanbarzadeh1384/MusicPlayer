"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Disc3, Play, Plus, Search } from "lucide-react";
import { AlbumCard } from "@/components/ui/album-card";
import { Artwork } from "@/components/ui/artwork";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { TrackList } from "@/components/ui/track-list";
import { useLibraryStore } from "@/lib/library/library-store";
import { buildAlbums, getAlbumTracks } from "@/lib/library/selectors";
import { usePlayerStore } from "@/lib/player/player-store";
import { useUIStore } from "@/lib/ui/ui-store";
import { formatLongDuration, normalizeText } from "@/lib/utils";

export function AlbumsView() {
  const searchParams = useSearchParams();
  const selectedKey = searchParams.get("album");
  const tracks = useLibraryStore((state) => state.tracks);
  const hydrated = useLibraryStore((state) => state.hydrated);
  const openImport = useUIStore((state) => state.openImport);
  const playContext = usePlayerStore((state) => state.playContext);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"name" | "recent">("name");

  const albums = useMemo(() => buildAlbums(tracks), [tracks]);
  const selectedAlbum = selectedKey
    ? albums.find((album) => album.key === selectedKey)
    : undefined;
  const selectedTracks = selectedAlbum
    ? getAlbumTracks(tracks, selectedAlbum.key)
    : [];

  const visibleAlbums = useMemo(() => {
    const needle = normalizeText(query);
    return [...albums]
      .filter(
        (album) =>
          !needle ||
          normalizeText(album.name).includes(needle) ||
          normalizeText(album.artist).includes(needle),
      )
      .sort((a, b) =>
        sort === "recent"
          ? (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0) ||
            a.name.localeCompare(b.name)
          : a.name.localeCompare(b.name),
      );
  }, [albums, query, sort]);

  if (!hydrated) return <PageSkeleton />;

  if (selectedKey) {
    if (!selectedAlbum) {
      return (
        <div className="fade-up">
          <EmptyState
            icon={Disc3}
            title="Album not found"
            description="This album is no longer in your library."
            action={
              <Link href="/albums">
                <Button variant="secondary">Back to albums</Button>
              </Link>
            }
          />
        </div>
      );
    }

    const ids = selectedTracks.map((track) => track.id);
    return (
      <div className="fade-up">
        <Link
          href="/albums"
          className="mb-7 inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
        >
          <ArrowLeft size={14} />
          All albums
        </Link>
        <header className="mb-9 flex flex-col gap-6 sm:flex-row sm:items-end">
          <Artwork
            kind="track"
            id={selectedAlbum.representativeTrackId}
            hasArtwork={selectedAlbum.hasArtwork}
            alt={`${selectedAlbum.name} artwork`}
            className="h-48 w-48 rounded-2xl shadow-[var(--shadow-soft)] sm:h-56 sm:w-56"
            iconSize={46}
          />
          <div className="min-w-0 flex-1">
            <p className="eyebrow mb-2">Album</p>
            <h1 className="font-display text-4xl leading-[0.95] text-[var(--text)] sm:text-6xl">
              {selectedAlbum.name}
            </h1>
            <p className="mt-3 text-sm font-semibold text-[var(--text)]">
              {selectedAlbum.artist}
              {selectedAlbum.year ? ` · ${selectedAlbum.year}` : ""}
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {selectedAlbum.trackCount}{" "}
              {selectedAlbum.trackCount === 1 ? "track" : "tracks"} ·{" "}
              {formatLongDuration(selectedAlbum.duration)}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button
                onClick={() => void playContext(ids, 0)}
                disabled={ids.length === 0}
              >
                <Play size={15} fill="currentColor" />
                Play album
              </Button>
            </div>
          </div>
        </header>
        <div className="surface rounded-2xl p-1.5">
          <TrackList
            tracks={selectedTracks}
            contextIds={ids}
            showIndex
            showAlbum={false}
            virtualize={false}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="Collection"
        title="Albums"
        description={
          albums.length > 0
            ? `${albums.length} ${albums.length === 1 ? "album" : "albums"} in your library.`
            : "Albums are created automatically from your track metadata."
        }
        actions={
          <Button onClick={() => openImport()}>
            <Plus size={15} />
            Import music
          </Button>
        }
      />

      {albums.length === 0 ? (
        <EmptyState
          icon={Disc3}
          title="No albums yet"
          description="Import music with album metadata and your albums will appear here automatically."
          action={
            <Button onClick={() => openImport()}>
              <Plus size={15} />
              Import music
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-5 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-faint)]"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter albums or artists…"
                aria-label="Filter albums"
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-sm text-[var(--text)] outline-none placeholder:text-[var(--text-faint)] focus:border-[var(--accent)]"
              />
            </div>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as "name" | "recent")}
              aria-label="Sort albums"
              className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text-muted)] outline-none focus:border-[var(--accent)]"
            >
              <option value="name">Name A–Z</option>
              <option value="recent">Recently played</option>
            </select>
          </div>
          {visibleAlbums.length === 0 ? (
            <EmptyState
              compact
              icon={Search}
              title="No matching albums"
              description="Try a different album or artist name."
            />
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {visibleAlbums.map((album) => (
                <AlbumCard
                  key={album.key}
                  album={album}
                  trackIds={getAlbumTracks(tracks, album.key).map(
                    (track) => track.id,
                  )}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
