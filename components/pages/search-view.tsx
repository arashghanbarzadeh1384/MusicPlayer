"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Clock3,
  Disc3,
  ListMusic,
  Music2,
  Search,
  Users,
  X,
} from "lucide-react";
import { Artwork } from "@/components/ui/artwork";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { useLibraryStore } from "@/lib/library/library-store";
import { buildAlbums, buildArtists } from "@/lib/library/selectors";
import { usePlaylistStore } from "@/lib/playlists/playlist-store";
import { usePlayerStore } from "@/lib/player/player-store";
import { searchLibrary } from "@/lib/search/search";
import { RECENT_SEARCHES_KEY } from "@/lib/config/constants";
import { useUIStore } from "@/lib/ui/ui-store";
import { cn, formatTime } from "@/lib/utils";

type FlatItem =
  | { kind: "song"; key: string; id: string }
  | { kind: "artist"; key: string; name: string }
  | { kind: "album"; key: string; albumKey: string }
  | { kind: "playlist"; key: string; id: string };

function loadRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string").slice(0, 6)
      : [];
  } catch {
    return [];
  }
}

export function SearchView() {
  const tracks = useLibraryStore((state) => state.tracks);
  const hydrated = useLibraryStore((state) => state.hydrated);
  const playlists = usePlaylistStore((state) => state.playlists);
  const playTrack = usePlayerStore((state) => state.playTrack);
  const openImport = useUIStore((state) => state.openImport);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const deferredQuery = useDeferredValue(query);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRecentSearches(loadRecentSearches());
    inputRef.current?.focus();
  }, []);

  const artists = useMemo(() => buildArtists(tracks), [tracks]);
  const albums = useMemo(() => buildAlbums(tracks), [tracks]);
  const results = useMemo(
    () => searchLibrary(tracks, playlists, artists, albums, deferredQuery),
    [albums, artists, deferredQuery, playlists, tracks],
  );

  const flatItems = useMemo<FlatItem[]>(() => {
    const items: FlatItem[] = [];
    for (const track of results.songs.slice(0, 8)) {
      items.push({ kind: "song", key: `song:${track.id}`, id: track.id });
    }
    for (const artist of results.artists.slice(0, 6)) {
      items.push({ kind: "artist", key: `artist:${artist.name}`, name: artist.name });
    }
    for (const album of results.albums.slice(0, 6)) {
      items.push({ kind: "album", key: `album:${album.key}`, albumKey: album.key });
    }
    for (const playlist of results.playlists.slice(0, 6)) {
      items.push({ kind: "playlist", key: `playlist:${playlist.id}`, id: playlist.id });
    }
    return items;
  }, [results]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActiveIndex(-1);
  }, [deferredQuery]);

  const indexByKey = useMemo(
    () => new Map(flatItems.map((item, index) => [item.key, index])),
    [flatItems],
  );

  const saveSearch = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setRecentSearches((current) => {
      const next = [
        trimmed,
        ...current.filter(
          (item) => item.toLowerCase() !== trimmed.toLowerCase(),
        ),
      ].slice(0, 6);
      try {
        window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // Recent searches are a convenience; ignore storage failures.
      }
      return next;
    });
  };

  const activateItem = (item: FlatItem) => {
    saveSearch(query);
    if (item.kind === "song") {
      void playTrack(item.id, results.songs.map((track) => track.id));
      return;
    }
    if (item.kind === "artist") {
      router.push(`/artists?artist=${encodeURIComponent(item.name)}`);
      return;
    }
    if (item.kind === "album") {
      router.push(`/albums?album=${encodeURIComponent(item.albumKey)}`);
      return;
    }
    router.push(`/playlists?id=${encodeURIComponent(item.id)}`);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (flatItems.length > 0) {
        setActiveIndex((index) => (index + 1) % flatItems.length);
      }
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (flatItems.length > 0) {
        setActiveIndex((index) =>
          index <= 0 ? flatItems.length - 1 : index - 1,
        );
      }
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (activeIndex >= 0 && flatItems[activeIndex]) {
        activateItem(flatItems[activeIndex]);
      } else if (query.trim()) {
        saveSearch(query);
        if (results.songs[0]) {
          void playTrack(
            results.songs[0].id,
            results.songs.map((track) => track.id),
          );
        }
      }
      return;
    }
    if (event.key === "Escape") {
      if (query) setQuery("");
      else inputRef.current?.blur();
    }
  };

  if (!hydrated) return <PageSkeleton />;

  const hasLibrary = tracks.length > 0 || playlists.length > 0;
  const isSearching = query.trim().length > 0;

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="Search"
        title="Find your sound"
        description="Search songs, artists, albums, and playlists across your private library."
      />

      {!hasLibrary ? (
        <EmptyState
          icon={Search}
          title="Nothing to search yet"
          description="Import music and your library will become instantly searchable."
          action={
            <Button onClick={() => openImport()}>Import music</Button>
          }
        />
      ) : (
        <>
          <div className="relative mb-8">
            <Search
              size={20}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-faint)]"
            />
            <input
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search your library…"
              aria-label="Search your library"
              autoComplete="off"
              className="h-14 w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] pl-12 pr-12 text-base text-[var(--text)] outline-none transition-colors placeholder:text-[var(--text-faint)] focus:border-[var(--accent)]"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("");
                  inputRef.current?.focus();
                }}
                className="absolute right-4 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-[var(--text-faint)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
              >
                <X size={16} />
              </button>
            ) : null}
          </div>

          {!isSearching ? (
            <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
              <section>
                <p className="eyebrow mb-3">Recent searches</p>
                {recentSearches.length > 0 ? (
                  <div className="space-y-1">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => {
                          setQuery(term);
                          inputRef.current?.focus();
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                      >
                        <Clock3 size={15} className="text-[var(--text-faint)]" />
                        {term}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="surface rounded-xl p-4 text-xs leading-5 text-[var(--text-muted)]">
                    Your recent searches will appear here. Use{" "}
                    <kbd className="rounded border border-[var(--border)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px]">
                      Ctrl K
                    </kbd>{" "}
                    to jump back to search from anywhere.
                  </p>
                )}
              </section>
              <section>
                <p className="eyebrow mb-3">Browse</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { href: "/songs", label: "All Songs", icon: Music2 },
                    { href: "/albums", label: "Albums", icon: Disc3 },
                    { href: "/artists", label: "Artists", icon: Users },
                    { href: "/playlists", label: "Playlists", icon: ListMusic },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="surface surface-hover flex items-center gap-3 rounded-xl p-3 text-sm font-semibold text-[var(--text)]"
                      >
                        <Icon size={16} className="text-[var(--accent)]" />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </section>
            </div>
          ) : results.total === 0 ? (
            <EmptyState
              compact
              icon={Search}
              title={`No results for "${query.trim()}"`}
              description="Try a different title, artist, album, or playlist name."
              action={
                <Button variant="secondary" size="sm" onClick={() => setQuery("")}>
                  Clear search
                </Button>
              }
            />
          ) : (
            <div className="space-y-8">
              {results.songs.length > 0 ? (
                <ResultSection title="Songs" count={results.songs.length}>
                  {results.songs.slice(0, 8).map((track) => {
                    const key = `song:${track.id}`;
                    const index = indexByKey.get(key) ?? -1;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() =>
                          activateItem({ kind: "song", key, id: track.id })
                        }
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors",
                          activeIndex === index
                            ? "bg-[var(--accent-soft)]"
                            : "hover:bg-[var(--surface-2)]",
                        )}
                      >
                        <Artwork
                          kind="track"
                          id={track.id}
                          hasArtwork={track.hasArtwork}
                          alt=""
                          className="h-11 w-11 rounded-lg"
                          iconSize={17}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-1 text-sm font-semibold text-[var(--text)]">
                            {track.title}
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-muted)]">
                            {track.artist} · {track.album}
                          </p>
                        </div>
                        <span className="text-xs tabular-nums text-[var(--text-faint)]">
                          {formatTime(track.duration)}
                        </span>
                      </button>
                    );
                  })}
                </ResultSection>
              ) : null}

              {results.artists.length > 0 ? (
                <ResultSection title="Artists" count={results.artists.length}>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {results.artists.slice(0, 6).map((artist) => {
                      const key = `artist:${artist.name}`;
                      const index = indexByKey.get(key) ?? -1;
                      return (
                        <button
                          key={artist.name}
                          type="button"
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() =>
                            activateItem({ kind: "artist", key, name: artist.name })
                          }
                          className={cn(
                            "flex items-center gap-3 rounded-xl p-2.5 text-left transition-colors",
                            activeIndex === index
                              ? "bg-[var(--accent-soft)]"
                              : "hover:bg-[var(--surface-2)]",
                          )}
                        >
                          <Artwork
                            kind="track"
                            id={artist.representativeTrackId}
                            hasArtwork={artist.hasArtwork}
                            alt=""
                            className="h-11 w-11 rounded-full"
                            iconSize={17}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-1 text-sm font-semibold text-[var(--text)]">
                              {artist.name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                              {artist.trackCount}{" "}
                              {artist.trackCount === 1 ? "track" : "tracks"}
                            </p>
                          </div>
                          <ArrowUpRight size={14} className="text-[var(--text-faint)]" />
                        </button>
                      );
                    })}
                  </div>
                </ResultSection>
              ) : null}

              {results.albums.length > 0 ? (
                <ResultSection title="Albums" count={results.albums.length}>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {results.albums.slice(0, 6).map((album) => {
                      const key = `album:${album.key}`;
                      const index = indexByKey.get(key) ?? -1;
                      return (
                        <button
                          key={album.key}
                          type="button"
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() =>
                            activateItem({
                              kind: "album",
                              key,
                              albumKey: album.key,
                            })
                          }
                          className={cn(
                            "flex items-center gap-3 rounded-xl p-2.5 text-left transition-colors",
                            activeIndex === index
                              ? "bg-[var(--accent-soft)]"
                              : "hover:bg-[var(--surface-2)]",
                          )}
                        >
                          <Artwork
                            kind="track"
                            id={album.representativeTrackId}
                            hasArtwork={album.hasArtwork}
                            alt=""
                            className="h-11 w-11 rounded-lg"
                            iconSize={17}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-1 text-sm font-semibold text-[var(--text)]">
                              {album.name}
                            </p>
                            <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--text-muted)]">
                              {album.artist}
                            </p>
                          </div>
                          <ArrowUpRight size={14} className="text-[var(--text-faint)]" />
                        </button>
                      );
                    })}
                  </div>
                </ResultSection>
              ) : null}

              {results.playlists.length > 0 ? (
                <ResultSection title="Playlists" count={results.playlists.length}>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {results.playlists.slice(0, 6).map((playlist) => {
                      const key = `playlist:${playlist.id}`;
                      const index = indexByKey.get(key) ?? -1;
                      return (
                        <button
                          key={playlist.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() =>
                            activateItem({
                              kind: "playlist",
                              key,
                              id: playlist.id,
                            })
                          }
                          className={cn(
                            "flex items-center gap-3 rounded-xl p-2.5 text-left transition-colors",
                            activeIndex === index
                              ? "bg-[var(--accent-soft)]"
                              : "hover:bg-[var(--surface-2)]",
                          )}
                        >
                          <Artwork
                            kind="playlist"
                            id={playlist.id}
                            hasArtwork={playlist.hasCover}
                            alt=""
                            className="h-11 w-11 rounded-lg"
                            iconSize={17}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-1 text-sm font-semibold text-[var(--text)]">
                              {playlist.name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                              {playlist.trackIds.length}{" "}
                              {playlist.trackIds.length === 1 ? "track" : "tracks"}
                            </p>
                          </div>
                          <ArrowUpRight size={14} className="text-[var(--text-faint)]" />
                        </button>
                      );
                    })}
                  </div>
                </ResultSection>
              ) : null}

              <p className="text-[11px] text-[var(--text-faint)]">
                Use ↑ ↓ to move through results and Enter to open or play.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function ResultSection({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-3 flex items-baseline gap-2">
        <h2 className="font-display text-2xl text-[var(--text)]">{title}</h2>
        <span className="text-[11px] text-[var(--text-faint)]">{count}</span>
      </div>
      <div className="surface rounded-2xl p-1.5">{children}</div>
    </section>
  );
}
