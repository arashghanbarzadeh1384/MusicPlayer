"use client";

import Link from "next/link";
import {
  Heart,
  ListMusic,
  Maximize2,
  Pause,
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
import { Artwork } from "@/components/ui/artwork";
import { IconButton } from "@/components/ui/icon-button";
import { Range } from "@/components/ui/range";
import { useCurrentTrack } from "@/hooks/use-current-track";
import { useLibraryStore } from "@/lib/library/library-store";
import { usePlayerStore } from "@/lib/player/player-store";
import { useUIStore } from "@/lib/ui/ui-store";
import { formatTime } from "@/lib/utils";

export function PlayerBar() {
  const track = useCurrentTrack();
  const currentTrackId = usePlayerStore((state) => state.currentTrackId);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const isLoading = usePlayerStore((state) => state.isLoading);
  const currentTime = usePlayerStore((state) => state.currentTime);
  const duration = usePlayerStore((state) => state.duration);
  const volume = usePlayerStore((state) => state.volume);
  const muted = usePlayerStore((state) => state.muted);
  const shuffle = usePlayerStore((state) => state.shuffle);
  const repeat = usePlayerStore((state) => state.repeat);
  const togglePlay = usePlayerStore((state) => state.togglePlay);
  const next = usePlayerStore((state) => state.next);
  const previous = usePlayerStore((state) => state.previous);
  const seek = usePlayerStore((state) => state.seek);
  const setVolume = usePlayerStore((state) => state.setVolume);
  const toggleMute = usePlayerStore((state) => state.toggleMute);
  const toggleShuffle = usePlayerStore((state) => state.toggleShuffle);
  const cycleRepeat = usePlayerStore((state) => state.cycleRepeat);
  const toggleFavorite = useLibraryStore((state) => state.toggleFavorite);
  const openImport = useUIStore((state) => state.openImport);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <footer className="player-bar" aria-label="Music player">
      <div
        className="absolute left-0 top-0 h-[2px] bg-[var(--accent)] transition-[width] duration-150 min-[901px]:hidden"
        style={{ width: `${progress}%` }}
      />
      <div className="grid h-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 min-[901px]:grid-cols-[minmax(220px,1fr)_minmax(360px,1.5fr)_minmax(220px,1fr)] min-[901px]:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {track ? (
            <>
              <Link href="/now-playing" className="shrink-0">
                <Artwork
                  kind="track"
                  id={track.id}
                  hasArtwork={track.hasArtwork}
                  alt={`${track.album} artwork`}
                  className="h-11 w-11 rounded-lg min-[901px]:h-14 min-[901px]:w-14 min-[901px]:rounded-xl"
                  iconSize={18}
                />
              </Link>
              <div className="min-w-0">
                <Link
                  href="/now-playing"
                  className="line-clamp-1 text-[13px] font-semibold text-[var(--text)] transition-colors hover:text-[var(--accent)]"
                >
                  {track.title}
                </Link>
                <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--text-muted)]">
                  {track.artist}
                </p>
              </div>
              <IconButton
                label={track.favorite ? "Remove from favorites" : "Add to favorites"}
                size="sm"
                active={track.favorite}
                onClick={() => void toggleFavorite(track.id)}
                className="hidden min-[901px]:inline-flex"
              >
                <Heart
                  size={16}
                  fill={track.favorite ? "currentColor" : "none"}
                />
              </IconButton>
            </>
          ) : (
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-[var(--text)]">
                Nothing playing
              </p>
              <button
                type="button"
                onClick={() => openImport()}
                className="mt-0.5 text-[11px] text-[var(--accent)] hover:underline"
              >
                Import music to begin
              </button>
            </div>
          )}
        </div>

        <div className="hidden min-w-0 flex-col items-center gap-1 min-[901px]:flex">
          <div className="flex items-center gap-2">
            <IconButton
              label="Shuffle"
              size="sm"
              active={shuffle}
              onClick={toggleShuffle}
              disabled={!currentTrackId}
            >
              <Shuffle size={15} />
            </IconButton>
            <IconButton
              label="Previous track"
              size="sm"
              onClick={() => void previous()}
              disabled={!currentTrackId}
            >
              <SkipBack size={18} fill="currentColor" />
            </IconButton>
            <button
              type="button"
              aria-label={isPlaying ? "Pause" : "Play"}
              onClick={() => void togglePlay()}
              disabled={!currentTrackId}
              className="grid h-10 w-10 place-items-center rounded-full bg-[var(--text)] text-[#090909] transition-transform hover:scale-105 active:scale-95 disabled:opacity-35"
            >
              {isLoading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : isPlaying ? (
                <Pause size={17} fill="currentColor" />
              ) : (
                <Play size={17} fill="currentColor" className="translate-x-[1px]" />
              )}
            </button>
            <IconButton
              label="Next track"
              size="sm"
              onClick={() => void next()}
              disabled={!currentTrackId}
            >
              <SkipForward size={18} fill="currentColor" />
            </IconButton>
            <IconButton
              label={
                repeat === "one"
                  ? "Repeat one"
                  : repeat === "all"
                    ? "Repeat all"
                    : "Repeat off"
              }
              size="sm"
              active={repeat !== "off"}
              onClick={cycleRepeat}
              disabled={!currentTrackId}
            >
              {repeat === "one" ? <Repeat1 size={15} /> : <Repeat size={15} />}
            </IconButton>
          </div>
          <div className="flex w-full items-center gap-2.5">
            <span className="w-9 text-right text-[10px] tabular-nums text-[var(--text-faint)]">
              {formatTime(currentTime)}
            </span>
            <Range
              aria-label="Seek"
              min={0}
              max={Math.max(duration, 0.01)}
              step={0.01}
              value={Math.min(currentTime, duration || 0)}
              progress={progress}
              disabled={!currentTrackId}
              onChange={(event) => seek(Number(event.target.value))}
            />
            <span className="w-9 text-[10px] tabular-nums text-[var(--text-faint)]">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            aria-label={isPlaying ? "Pause" : "Play"}
            onClick={() => void togglePlay()}
            disabled={!currentTrackId}
            className="grid h-10 w-10 place-items-center rounded-full text-[var(--text)] disabled:opacity-35 min-[901px]:hidden"
          >
            {isLoading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : isPlaying ? (
              <Pause size={20} fill="currentColor" />
            ) : (
              <Play size={20} fill="currentColor" />
            )}
          </button>
          <IconButton
            label="Next track"
            size="sm"
            onClick={() => void next()}
            disabled={!currentTrackId}
            className="min-[901px]:hidden"
          >
            <SkipForward size={19} fill="currentColor" />
          </IconButton>

          <div className="hidden items-center gap-1 min-[901px]:flex">
            <IconButton
              label={muted ? "Unmute" : "Mute"}
              size="sm"
              onClick={toggleMute}
            >
              <VolumeIcon size={17} />
            </IconButton>
            <div className="w-24">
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
            <Link
              href="/queue"
              aria-label="Open queue"
              title="Queue"
              className="grid h-9 w-9 place-items-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            >
              <ListMusic size={17} />
            </Link>
            <Link
              href="/now-playing"
              aria-label="Open now playing"
              title="Now playing"
              className="grid h-9 w-9 place-items-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            >
              <Maximize2 size={16} />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
