"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Disc3,
  Heart,
  Info,
  ListMusic,
  Mic2,
  Pause,
  Pencil,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";
import { QueueList } from "@/components/player/queue-list";
import { Visualizer } from "@/components/player/visualizer";
import { Artwork } from "@/components/ui/artwork";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { Range } from "@/components/ui/range";
import { useCurrentTrack } from "@/hooks/use-current-track";
import { useLibraryStore } from "@/lib/library/library-store";
import { getAlbumKey } from "@/lib/library/selectors";
import { usePlayerStore } from "@/lib/player/player-store";
import { useSettingsStore } from "@/lib/settings/settings-store";
import { useUIStore } from "@/lib/ui/ui-store";
import {
  cn,
  formatBytes,
  formatDate,
  formatTime,
  relativeDate,
} from "@/lib/utils";

type Tab = "queue" | "lyrics" | "details";

export function NowPlayingView() {
  const track = useCurrentTrack();
  const hydrated = useLibraryStore((state) => state.hydrated);
  const toggleFavorite = useLibraryStore((state) => state.toggleFavorite);
  const currentTrackId = usePlayerStore((state) => state.currentTrackId);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const isLoading = usePlayerStore((state) => state.isLoading);
  const currentTime = usePlayerStore((state) => state.currentTime);
  const duration = usePlayerStore((state) => state.duration);
  const volume = usePlayerStore((state) => state.volume);
  const muted = usePlayerStore((state) => state.muted);
  const shuffle = usePlayerStore((state) => state.shuffle);
  const repeat = usePlayerStore((state) => state.repeat);
  const queue = usePlayerStore((state) => state.queue);
  const queueIndex = usePlayerStore((state) => state.queueIndex);
  const togglePlay = usePlayerStore((state) => state.togglePlay);
  const next = usePlayerStore((state) => state.next);
  const previous = usePlayerStore((state) => state.previous);
  const seek = usePlayerStore((state) => state.seek);
  const setVolume = usePlayerStore((state) => state.setVolume);
  const toggleMute = usePlayerStore((state) => state.toggleMute);
  const toggleShuffle = usePlayerStore((state) => state.toggleShuffle);
  const cycleRepeat = usePlayerStore((state) => state.cycleRepeat);
  const openEditTrack = useUIStore((state) => state.openEditTrack);
  const visualizerStyle = useSettingsStore((state) => state.visualizerStyle);
  const [tab, setTab] = useState<Tab>("queue");

  useEffect(() => {
    if (!track) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (track.lyrics) setTab("lyrics");
    else if (queue.length > queueIndex + 1) setTab("queue");
    else setTab("details");
    // Only reset when the track changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track?.id]);

  if (!hydrated) return <PageSkeleton />;

  if (!track || !currentTrackId) {
    return (
      <div className="fade-up">
        <EmptyState
          icon={Disc3}
          title="Nothing is playing"
          description="Choose a track from your library and it will appear here with artwork, lyrics, queue, and live audio visualization."
          action={
            <Link href="/songs">
              <Button>Browse all songs</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  const upcomingCount = Math.max(0, queue.length - queueIndex - 1);
  const albumKey = getAlbumKey(track);

  return (
    <div className="fade-up">
      <div className="mb-7 flex items-center justify-between gap-3">
        <p className="eyebrow">Now playing</p>
        <Link
          href="/queue"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
        >
          <ListMusic size={14} />
          {queue.length} in queue
        </Link>
      </div>

      <div className="grid gap-9 xl:grid-cols-[minmax(0,1.05fr)_minmax(380px,0.95fr)] xl:gap-14">
        <div className="min-w-0">
          <div className="mx-auto w-full max-w-[560px]">
            <Artwork
              kind="track"
              id={track.id}
              hasArtwork={track.hasArtwork}
              alt={`${track.album} artwork`}
              className="aspect-square w-full rounded-3xl shadow-[0_32px_90px_rgba(0,0,0,0.42)]"
              iconSize={72}
            />
            <div className="surface mt-4 h-24 overflow-hidden rounded-2xl px-3 py-2">
              <div className="flex items-center justify-between px-1 pb-1">
                <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--text-faint)]">
                  {visualizerStyle === "wave"
                    ? "Waveform"
                    : visualizerStyle === "mirror"
                      ? "Mirrored spectrum"
                      : "Audio spectrum"}
                </span>
                <span className="text-[9px] text-[var(--text-faint)]">
                  {isPlaying ? "Live" : "Idle"}
                </span>
              </div>
              <div className="h-[72px]">
                <Visualizer />
              </div>
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-display text-4xl leading-[0.95] text-[var(--text)] sm:text-6xl">
                {track.title}
              </h1>
              <p className="mt-3 text-base font-semibold text-[var(--text-muted)]">
                {track.artist}
              </p>
              <Link
                href={`/albums?album=${encodeURIComponent(albumKey)}`}
                className="mt-1 inline-block text-xs text-[var(--text-faint)] transition-colors hover:text-[var(--accent)]"
              >
                {track.album}
                {track.year ? ` · ${track.year}` : ""}
              </Link>
            </div>
            <IconButton
              label={track.favorite ? "Remove from favorites" : "Add to favorites"}
              active={track.favorite}
              onClick={() => void toggleFavorite(track.id)}
              className="mt-1"
            >
              <Heart
                size={19}
                fill={track.favorite ? "currentColor" : "none"}
              />
            </IconButton>
          </div>

          <div className="mt-8">
            <Range
              aria-label="Seek"
              min={0}
              max={Math.max(duration, 0.01)}
              step={0.01}
              value={Math.min(currentTime, duration || 0)}
              progress={progress}
              onChange={(event) => seek(Number(event.target.value))}
            />
            <div className="mt-1 flex justify-between text-[11px] tabular-nums text-[var(--text-faint)]">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-3">
            <IconButton
              label="Shuffle"
              active={shuffle}
              onClick={toggleShuffle}
            >
              <Shuffle size={18} />
            </IconButton>
            <IconButton label="Previous track" size="lg" onClick={() => void previous()}>
              <SkipBack size={22} fill="currentColor" />
            </IconButton>
            <button
              type="button"
              aria-label={isPlaying ? "Pause" : "Play"}
              onClick={() => void togglePlay()}
              className="grid h-16 w-16 place-items-center rounded-full bg-[var(--text)] text-[#090909] shadow-[0_14px_40px_rgba(0,0,0,0.3)] transition-transform hover:scale-105 active:scale-95"
            >
              {isLoading ? (
                <span className="h-6 w-6 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : isPlaying ? (
                <Pause size={25} fill="currentColor" />
              ) : (
                <Play size={25} fill="currentColor" className="translate-x-[2px]" />
              )}
            </button>
            <IconButton label="Next track" size="lg" onClick={() => void next()}>
              <SkipForward size={22} fill="currentColor" />
            </IconButton>
            <IconButton
              label={
                repeat === "one"
                  ? "Repeat one"
                  : repeat === "all"
                    ? "Repeat all"
                    : "Repeat off"
              }
              active={repeat !== "off"}
              onClick={cycleRepeat}
            >
              {repeat === "one" ? <Repeat1 size={18} /> : <Repeat size={18} />}
            </IconButton>
          </div>

          <div className="mx-auto mt-6 flex max-w-xs items-center gap-2.5">
            <IconButton label={muted ? "Unmute" : "Mute"} size="sm" onClick={toggleMute}>
              <VolumeIcon size={17} />
            </IconButton>
            <Range
              aria-label="Volume"
              min={0}
              max={1}
              step={0.01}
              value={muted ? 0 : volume}
              progress={(muted ? 0 : volume) * 100}
              onChange={(event) => setVolume(Number(event.target.value))}
            />
          </div>

          <div className="mt-9">
            <div className="flex gap-1 border-b border-[var(--border)]">
              {(
                [
                  { id: "queue", label: `Queue${upcomingCount ? ` · ${upcomingCount}` : ""}`, icon: ListMusic },
                  { id: "lyrics", label: "Lyrics", icon: Mic2 },
                  { id: "details", label: "Details", icon: Info },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={cn(
                      "relative inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold transition-colors",
                      tab === item.id
                        ? "text-[var(--text)]"
                        : "text-[var(--text-faint)] hover:text-[var(--text-muted)]",
                    )}
                  >
                    <Icon size={14} />
                    {item.label}
                    {tab === item.id ? (
                      <span className="absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-[var(--accent)]" />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="pt-3">
              {tab === "queue" ? (
                <div className="max-h-[340px] overflow-y-auto">
                  <QueueList emptyMessage="Nothing is queued after this track." />
                </div>
              ) : null}

              {tab === "lyrics" ? (
                track.lyrics ? (
                  <div className="max-h-[340px] overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/35 p-5">
                    <p className="whitespace-pre-wrap text-sm leading-8 text-[var(--text-muted)]">
                      {track.lyrics}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/35 p-5 text-center">
                    <Mic2 size={20} className="mx-auto text-[var(--text-faint)]" />
                    <p className="mt-3 text-sm font-semibold text-[var(--text)]">
                      No lyrics available
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">
                      Add lyrics from the track editor and they will appear here
                      while you listen.
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="mt-4"
                      onClick={() => openEditTrack(track.id)}
                    >
                      <Pencil size={13} />
                      Add lyrics
                    </Button>
                  </div>
                )
              ) : null}

              {tab === "details" ? (
                <dl className="grid grid-cols-2 gap-x-5 gap-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/35 p-5 text-xs">
                  <Detail label="Album" value={track.album} />
                  <Detail label="Artist" value={track.artist} />
                  <Detail label="Genre" value={track.genre ?? "—"} />
                  <Detail label="Release year" value={track.year ? String(track.year) : "—"} />
                  <Detail
                    label="Track"
                    value={
                      track.trackNumber
                        ? `${track.discNumber ? `${track.discNumber}.` : ""}${track.trackNumber}`
                        : "—"
                    }
                  />
                  <Detail label="Duration" value={formatTime(track.duration)} />
                  <Detail label="File" value={track.fileName} />
                  <Detail label="Format" value={track.mimeType || "Audio"} />
                  <Detail label="Size" value={formatBytes(track.size)} />
                  <Detail label="Added" value={formatDate(track.addedAt)} />
                  <Detail label="Play count" value={String(track.playCount)} />
                  <Detail label="Last played" value={relativeDate(track.lastPlayedAt)} />
                </dl>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-faint)]">
        {label}
      </dt>
      <dd className="mt-1 break-words text-xs text-[var(--text)]">{value}</dd>
    </div>
  );
}
