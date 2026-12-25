"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  ArrowUpRight,
  Clock3,
  Disc3,
  Heart,
  Library,
  ListMusic,
  Music2,
  Play,
  Plus,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { SectionHeader } from "@/components/ui/section-header";
import { TrackList } from "@/components/ui/track-list";
import { useLibraryStore } from "@/lib/library/library-store";
import {
  buildAlbums,
  buildArtists,
  getTotalDuration,
} from "@/lib/library/selectors";
import { buildSmartPlaylists } from "@/lib/playlists/service";
import { usePlaylistStore } from "@/lib/playlists/playlist-store";
import { usePlayerStore } from "@/lib/player/player-store";
import { useUIStore } from "@/lib/ui/ui-store";
import { formatLongDuration } from "@/lib/utils";

export function LibraryView() {
  const tracks = useLibraryStore((state) => state.tracks);
  const hydrated = useLibraryStore((state) => state.hydrated);
  const playlists = usePlaylistStore((state) => state.playlists);
  const openImport = useUIStore((state) => state.openImport);
  const playContext = usePlayerStore((state) => state.playContext);

  const data = useMemo(() => {
    const albums = buildAlbums(tracks);
    const artists = buildArtists(tracks);
    const smart = buildSmartPlaylists(tracks);
    const recent = [...tracks].sort((a, b) => b.addedAt - a.addedAt).slice(0, 6);
    return { albums, artists, smart, recent };
  }, [tracks]);

  if (!hydrated) return <PageSkeleton />;

  if (tracks.length === 0) {
    return (
      <div className="fade-up">
        <PageHeader
          eyebrow="Collection"
          title="Your library"
          description="Everything you have added to NOIR lives here."
        />
        <EmptyState
          icon={Library}
          title="Your library is empty"
          description="Import music from your computer and it will be organized into songs, albums, artists, playlists, and smart collections."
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

  const cards = [
    {
      href: "/songs",
      label: "All Songs",
      value: tracks.length.toLocaleString(),
      meta: formatLongDuration(getTotalDuration(tracks)),
      icon: Music2,
    },
    {
      href: "/albums",
      label: "Albums",
      value: data.albums.length.toLocaleString(),
      meta: "In your collection",
      icon: Disc3,
    },
    {
      href: "/artists",
      label: "Artists",
      value: data.artists.length.toLocaleString(),
      meta: "Across your library",
      icon: Users,
    },
    {
      href: "/playlists",
      label: "Playlists",
      value: playlists.length.toLocaleString(),
      meta: "Curated by you",
      icon: ListMusic,
    },
    {
      href: "/favorites",
      label: "Favorites",
      value: tracks.filter((track) => track.favorite).length.toLocaleString(),
      meta: "Marked with a heart",
      icon: Heart,
    },
    {
      href: "/recent",
      label: "Recently Played",
      value: tracks
        .filter((track) => Boolean(track.lastPlayedAt))
        .length.toLocaleString(),
      meta: "Listening history",
      icon: Clock3,
    },
    {
      href: "/most-played",
      label: "Most Played",
      value: tracks.filter((track) => track.playCount > 0).length.toLocaleString(),
      meta: "Your repeat favorites",
      icon: TrendingUp,
    },
  ];

  return (
    <div className="fade-up space-y-11">
      <PageHeader
        eyebrow="Collection"
        title="Your library"
        description={`${tracks.length.toLocaleString()} tracks · ${formatLongDuration(
          getTotalDuration(tracks),
        )} · ${playlists.length} ${
          playlists.length === 1 ? "playlist" : "playlists"
        }`}
        actions={
          <Button onClick={() => openImport()}>
            <Plus size={15} />
            Import music
          </Button>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="surface surface-hover group flex items-center gap-4 rounded-2xl p-4"
            >
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[var(--surface-2)] text-[var(--accent)]">
                <Icon size={20} strokeWidth={1.6} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-faint)]">
                  {card.label}
                </p>
                <p className="mt-0.5 font-display text-2xl leading-none text-[var(--text)]">
                  {card.value}
                </p>
                <p className="mt-1 line-clamp-1 text-[11px] text-[var(--text-muted)]">
                  {card.meta}
                </p>
              </div>
              <ArrowUpRight
                size={15}
                className="text-[var(--text-faint)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--text)]"
              />
            </Link>
          );
        })}
      </section>

      <section>
        <SectionHeader
          eyebrow="Automatic collections"
          title="Smart playlists"
          description="Always up to date, generated from your real listening activity."
        />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {data.smart.map((smart) => (
            <div
              key={smart.id}
              className="surface flex flex-col rounded-2xl p-4"
            >
              <div className="flex items-center justify-between">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Sparkles size={16} />
                </div>
                <button
                  type="button"
                  aria-label={`Play ${smart.name}`}
                  disabled={smart.trackIds.length === 0}
                  onClick={() => void playContext(smart.trackIds, 0)}
                  className="grid h-8 w-8 place-items-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)] disabled:opacity-30"
                >
                  <Play size={15} fill="currentColor" />
                </button>
              </div>
              <p className="mt-3 text-sm font-semibold text-[var(--text)]">
                {smart.name}
              </p>
              <p className="mt-1 flex-1 text-[11px] leading-5 text-[var(--text-muted)]">
                {smart.description}
              </p>
              <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-faint)]">
                {smart.trackIds.length} {smart.trackIds.length === 1 ? "track" : "tracks"}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionHeader
          eyebrow="Newest first"
          title="Recently added"
          href="/songs"
        />
        <div className="surface rounded-2xl p-1.5">
          <TrackList
            tracks={data.recent}
            contextIds={data.recent.map((track) => track.id)}
            virtualize={false}
          />
        </div>
      </section>
    </div>
  );
}
