"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  ArrowUpRight,
  Disc3,
  Heart,
  Library,
  ListMusic,
  Play,
  Plus,
  Sparkles,
} from "lucide-react";
import { AlbumCard } from "@/components/ui/album-card";
import { ArtistCard } from "@/components/ui/artist-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { PlaylistCard } from "@/components/ui/playlist-card";
import { SectionHeader } from "@/components/ui/section-header";
import { TrackList } from "@/components/ui/track-list";
import { quickAccess } from "@/lib/config/navigation";
import { useLibraryStore } from "@/lib/library/library-store";
import {
  buildAlbums,
  buildArtists,
  getAlbumTracks,
  getPlaylistDuration,
  getTotalDuration,
} from "@/lib/library/selectors";
import { usePlaylistStore } from "@/lib/playlists/playlist-store";
import { usePlayerStore } from "@/lib/player/player-store";
import { useUIStore } from "@/lib/ui/ui-store";
import { formatLongDuration, getGreeting } from "@/lib/utils";

export function HomeView() {
  const tracks = useLibraryStore((state) => state.tracks);
  const hydrated = useLibraryStore((state) => state.hydrated);
  const playlists = usePlaylistStore((state) => state.playlists);
  const playContext = usePlayerStore((state) => state.playContext);
  const openImport = useUIStore((state) => state.openImport);

  const data = useMemo(() => {
    const albums = buildAlbums(tracks);
    const artists = buildArtists(tracks);
    const recentlyAdded = [...tracks]
      .sort((a, b) => b.addedAt - a.addedAt)
      .slice(0, 8);
    const recentlyPlayed = tracks
      .filter((track) => Boolean(track.lastPlayedAt))
      .sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0))
      .slice(0, 6);
    const favorites = tracks
      .filter((track) => track.favorite)
      .sort((a, b) => b.addedAt - a.addedAt)
      .slice(0, 6);
    const recentAlbums = albums
      .filter((album) => Boolean(album.lastPlayedAt))
      .sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0))
      .slice(0, 5);
    const topArtists = [...artists]
      .sort(
        (a, b) =>
          b.playCount - a.playCount ||
          b.trackCount - a.trackCount ||
          a.name.localeCompare(b.name),
      )
      .slice(0, 5);
    const recentPlaylists = [...playlists]
      .sort(
        (a, b) =>
          (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0) ||
          b.updatedAt - a.updatedAt,
      )
      .slice(0, 5);
    const continueTracks =
      recentlyPlayed.length > 0 ? recentlyPlayed : recentlyAdded.slice(0, 6);
    return {
      albums,
      artists,
      recentlyAdded,
      recentlyPlayed,
      favorites,
      recentAlbums,
      topArtists,
      recentPlaylists,
      continueTracks,
    };
  }, [playlists, tracks]);

  if (!hydrated) return <PageSkeleton />;

  if (tracks.length === 0) {
    return (
      <div className="fade-up space-y-10">
        <section>
          <p className="eyebrow mb-3">Your private listening room</p>
          <h1 className="font-display text-5xl leading-[0.95] text-[var(--text)] sm:text-7xl">
            {getGreeting()}.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-[var(--text-muted)]">
            A quiet, beautiful place for the music you own. Import your
            collection and NOIR will keep it close — no account, no cloud, no
            noise.
          </p>
        </section>
        <EmptyState
          icon={Library}
          title="Your library is waiting"
          description="Add music from your computer to begin. Your files stay in this browser and remain available after you close it."
          action={
            <div className="flex flex-col items-center gap-3">
              <Button size="lg" onClick={() => openImport()}>
                <Plus size={17} />
                Import music
              </Button>
              <p className="text-[11px] text-[var(--text-faint)]">
                MP3 · WAV · FLAC · M4A · AAC · OGG · OPUS
              </p>
            </div>
          }
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <Feature
            icon={Sparkles}
            title="Local-first"
            text="Audio files are stored privately in IndexedDB on this device."
          />
          <Feature
            icon={Disc3}
            title="Your metadata, preserved"
            text="Artwork, artist, album, genre, year, track number, and lyrics are read on import."
          />
          <Feature
            icon={Heart}
            title="Built for daily listening"
            text="Persistent playback, queue management, playlists, search, and a real audio equalizer."
          />
        </div>
      </div>
    );
  }

  const totalDuration = getTotalDuration(tracks);

  return (
    <div className="fade-up space-y-12">
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-6 py-8 sm:px-9 sm:py-10">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[var(--accent-soft)] blur-3xl" />
        <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div>
            <p className="eyebrow mb-3">Your private listening room</p>
            <h1 className="font-display text-5xl leading-[0.92] text-[var(--text)] sm:text-7xl">
              {getGreeting()}.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-[var(--text-muted)]">
              {tracks.length.toLocaleString()} tracks, {data.albums.length}{" "}
              albums, and {data.artists.length} artists —{" "}
              {formatLongDuration(totalDuration)} of music, all yours.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="lg"
              onClick={() => void playContext(tracks.map((track) => track.id), 0)}
            >
              <Play size={16} fill="currentColor" />
              Play library
            </Button>
            <Button variant="secondary" size="lg" onClick={() => openImport()}>
              <Plus size={16} />
              Import music
            </Button>
          </div>
        </div>
      </section>

      <section>
        <SectionHeader
          eyebrow={
            data.recentlyPlayed.length > 0
              ? "Pick up where you left off"
              : "Fresh in your library"
          }
          title={
            data.recentlyPlayed.length > 0
              ? "Continue listening"
              : "Recently added"
          }
          href="/recent"
        />
        <div className="surface rounded-2xl p-1.5">
          <TrackList
            tracks={data.continueTracks}
            contextIds={data.continueTracks.map((track) => track.id)}
            showAlbum
            virtualize={false}
          />
        </div>
      </section>

      <section>
        <SectionHeader
          eyebrow="New arrivals"
          title="Recently added"
          href="/songs"
          linkLabel="All songs"
        />
        <div className="surface rounded-2xl p-1.5">
          <TrackList
            tracks={data.recentlyAdded}
            contextIds={data.recentlyAdded.map((track) => track.id)}
            showAlbum
            virtualize={false}
          />
        </div>
      </section>

      {data.favorites.length > 0 ? (
        <section>
          <SectionHeader
            eyebrow="Close to your heart"
            title="Your favorite tracks"
            href="/favorites"
          />
          <div className="surface rounded-2xl p-1.5">
            <TrackList
              tracks={data.favorites}
              contextIds={data.favorites.map((track) => track.id)}
              showAlbum
              virtualize={false}
            />
          </div>
        </section>
      ) : null}

      <section>
        <SectionHeader
          eyebrow="Curated by you"
          title="Your playlists"
          href="/playlists"
          linkLabel="Manage playlists"
        />
        {data.recentPlaylists.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-5">
            {data.recentPlaylists.map((playlist) => (
              <PlaylistCard
                key={playlist.id}
                playlist={playlist}
                trackCount={playlist.trackIds.length}
                duration={getPlaylistDuration(tracks, playlist)}
              />
            ))}
          </div>
        ) : (
          <div className="surface flex flex-col items-start justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <ListMusic size={21} />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--text)]">
                  No playlists yet
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Build a playlist for a mood, a moment, or a long night.
                </p>
              </div>
            </div>
            <Link
              href="/playlists"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              Create a playlist <ArrowUpRight size={14} />
            </Link>
          </div>
        )}
      </section>

      {data.recentAlbums.length > 0 ? (
        <section>
          <SectionHeader
            eyebrow="Back in rotation"
            title="Recently played albums"
            href="/albums"
          />
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-5">
            {data.recentAlbums.map((album) => (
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

      {data.topArtists.some((artist) => artist.playCount > 0) ? (
        <section>
          <SectionHeader
            eyebrow="On repeat"
            title="Most played artists"
            href="/artists"
          />
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-5">
            {data.topArtists.map((artist) => (
              <ArtistCard
                key={artist.name}
                artist={artist}
                trackIds={tracks
                  .filter((track) => track.artist === artist.name)
                  .map((track) => track.id)}
              />
            ))}
          </div>
        </section>
      ) : null}

      <section>
        <SectionHeader eyebrow="One tap away" title="Quick access" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickAccess.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="surface surface-hover group flex items-center gap-4 rounded-2xl p-4"
              >
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[var(--surface-2)] text-[var(--accent)] transition-colors group-hover:bg-[var(--accent-soft)]">
                  <Icon size={19} strokeWidth={1.7} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--text)]">
                    {item.label}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-muted)]">
                    {item.description}
                  </p>
                </div>
                <ArrowUpRight
                  size={15}
                  className="text-[var(--text-faint)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--text)]"
                />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Feature({
  icon: Icon,
  title,
  text,
}: {
  icon: typeof Sparkles;
  title: string;
  text: string;
}) {
  return (
    <div className="surface rounded-2xl p-5">
      <Icon size={18} className="text-[var(--accent)]" />
      <p className="mt-3 text-sm font-semibold text-[var(--text)]">{title}</p>
      <p className="mt-1.5 text-xs leading-5 text-[var(--text-muted)]">{text}</p>
    </div>
  );
}
