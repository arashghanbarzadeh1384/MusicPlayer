"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Play, Plus, Search, Users } from "lucide-react";
import { AlbumCard } from "@/components/ui/album-card";
import { ArtistCard } from "@/components/ui/artist-card";
import { Artwork } from "@/components/ui/artwork";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { TrackList } from "@/components/ui/track-list";
import { useLibraryStore } from "@/lib/library/library-store";
import {
  buildAlbums,
  buildArtists,
  getAlbumTracks,
  getArtistTracks,
} from "@/lib/library/selectors";
import { usePlayerStore } from "@/lib/player/player-store";
import { useUIStore } from "@/lib/ui/ui-store";
import { normalizeText } from "@/lib/utils";

export function ArtistsView() {
  const searchParams = useSearchParams();
  const selectedName = searchParams.get("artist");
  const tracks = useLibraryStore((state) => state.tracks);
  const hydrated = useLibraryStore((state) => state.hydrated);
  const openImport = useUIStore((state) => state.openImport);
  const playContext = usePlayerStore((state) => state.playContext);
  const [query, setQuery] = useState("");

  const artists = useMemo(() => buildArtists(tracks), [tracks]);
  const selectedArtist = selectedName
    ? artists.find(
        (artist) =>
          normalizeText(artist.name) === normalizeText(selectedName),
      )
    : undefined;
  const selectedTracks = selectedArtist
    ? getArtistTracks(tracks, selectedArtist.name)
    : [];
  const selectedAlbums = selectedArtist
    ? buildAlbums(selectedTracks)
    : [];

  const visibleArtists = useMemo(() => {
    const needle = normalizeText(query);
    return [...artists]
      .filter((artist) => !needle || normalizeText(artist.name).includes(needle))
      .sort(
        (a, b) =>
          b.playCount - a.playCount || a.name.localeCompare(b.name),
      );
  }, [artists, query]);

  if (!hydrated) return <PageSkeleton />;

  if (selectedName) {
    if (!selectedArtist) {
      return (
        <div className="fade-up">
          <EmptyState
            icon={Users}
            title="Artist not found"
            description="This artist is no longer in your library."
            action={
              <Link href="/artists">
                <Button variant="secondary">Back to artists</Button>
              </Link>
            }
          />
        </div>
      );
    }

    const ids = selectedTracks.map((track) => track.id);
    return (
      <div className="fade-up space-y-10">
        <div>
          <Link
            href="/artists"
            className="mb-7 inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
          >
            <ArrowLeft size={14} />
            All artists
          </Link>
          <header className="flex flex-col gap-6 sm:flex-row sm:items-end">
            <Artwork
              kind="track"
              id={selectedArtist.representativeTrackId}
              hasArtwork={selectedArtist.hasArtwork}
              alt={`${selectedArtist.name} artwork`}
              className="h-44 w-44 rounded-full shadow-[var(--shadow-soft)] sm:h-52 sm:w-52"
              iconSize={44}
            />
            <div className="min-w-0 flex-1">
              <p className="eyebrow mb-2">Artist</p>
              <h1 className="font-display text-4xl leading-[0.95] text-[var(--text)] sm:text-6xl">
                {selectedArtist.name}
              </h1>
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                {selectedArtist.trackCount}{" "}
                {selectedArtist.trackCount === 1 ? "track" : "tracks"} ·{" "}
                {selectedArtist.albumCount}{" "}
                {selectedArtist.albumCount === 1 ? "album" : "albums"} ·{" "}
                {selectedArtist.playCount} plays
              </p>
              <div className="mt-5">
                <Button onClick={() => void playContext(ids, 0)}>
                  <Play size={15} fill="currentColor" />
                  Play artist
                </Button>
              </div>
            </div>
          </header>
        </div>

        <section>
          <h2 className="font-display mb-4 text-3xl text-[var(--text)]">Songs</h2>
          <div className="surface rounded-2xl p-1.5">
            <TrackList
              tracks={selectedTracks}
              contextIds={ids}
              showAlbum
              virtualize={false}
            />
          </div>
        </section>

        {selectedAlbums.length > 0 ? (
          <section>
            <h2 className="font-display mb-4 text-3xl text-[var(--text)]">
              Albums
            </h2>
            <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-5">
              {selectedAlbums.map((album) => (
                <AlbumCard
                  key={album.key}
                  album={album}
                  trackIds={getAlbumTracks(tracks, album.key).map(
                    (track) => track.id,
                  )}
                />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    );
  }

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="Collection"
        title="Artists"
        description={
          artists.length > 0
            ? `${artists.length} ${artists.length === 1 ? "artist" : "artists"} in your library.`
            : "Artists are created automatically from your track metadata."
        }
        actions={
          <Button onClick={() => openImport()}>
            <Plus size={15} />
            Import music
          </Button>
        }
      />

      {artists.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No artists yet"
          description="Import music with artist metadata and your artists will appear here automatically."
          action={
            <Button onClick={() => openImport()}>
              <Plus size={15} />
              Import music
            </Button>
          }
        />
      ) : (
        <>
          <div className="relative mb-6 max-w-md">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-faint)]"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter artists…"
              aria-label="Filter artists"
              className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-sm text-[var(--text)] outline-none placeholder:text-[var(--text-faint)] focus:border-[var(--accent)]"
            />
          </div>
          {visibleArtists.length === 0 ? (
            <EmptyState
              compact
              icon={Search}
              title="No matching artists"
              description="Try a different artist name."
            />
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {visibleArtists.map((artist) => (
                <ArtistCard
                  key={artist.name}
                  artist={artist}
                  trackIds={tracks
                    .filter((track) => track.artist === artist.name)
                    .map((track) => track.id)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
