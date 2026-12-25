"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Heart,
  ListPlus,
  ListStart,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Trash2,
  X,
} from "lucide-react";
import { Artwork } from "@/components/ui/artwork";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { IconButton } from "@/components/ui/icon-button";
import { useLibraryStore } from "@/lib/library/library-store";
import { usePlayerStore } from "@/lib/player/player-store";
import type { Track } from "@/lib/types";
import { useUIStore } from "@/lib/ui/ui-store";
import { cn, formatTime } from "@/lib/utils";

interface TrackRowProps {
  track: Track;
  contextIds: string[];
  index?: number;
  showAlbum?: boolean;
  metaText?: string;
  style?: CSSProperties;
  onRemoveFromPlaylist?: () => void;
  draggable?: boolean;
  onDragStart?: () => void;
  onDragOver?: () => void;
  onDrop?: () => void;
  onDragEnd?: () => void;
  className?: string;
}

export function TrackRow({
  track,
  contextIds,
  index,
  showAlbum = true,
  metaText,
  style,
  onRemoveFromPlaylist,
  draggable = false,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  className,
}: TrackRowProps) {
  const currentTrackId = usePlayerStore((state) => state.currentTrackId);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const playTrack = usePlayerStore((state) => state.playTrack);
  const togglePlay = usePlayerStore((state) => state.togglePlay);
  const addToQueue = usePlayerStore((state) => state.addToQueue);
  const playNext = usePlayerStore((state) => state.playNext);
  const toggleFavorite = useLibraryStore((state) => state.toggleFavorite);
  const deleteTrack = useLibraryStore((state) => state.deleteTrack);
  const openEditTrack = useUIStore((state) => state.openEditTrack);
  const toast = useUIStore((state) => state.toast);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isCurrent = currentTrackId === track.id;
  const playing = isCurrent && isPlaying;

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  const handlePlay = () => {
    if (isCurrent) void togglePlay();
    else void playTrack(track.id, contextIds);
  };

  return (
    <>
      <div
        style={style}
        draggable={draggable}
        onDragStart={onDragStart}
        onDragOver={(event) => {
          if (onDragOver) {
            event.preventDefault();
            onDragOver();
          }
        }}
        onDrop={(event) => {
          if (onDrop) {
            event.preventDefault();
            onDrop();
          }
        }}
        onDragEnd={onDragEnd}
        onClick={handlePlay}
        className={cn(
          "group grid h-16 cursor-pointer grid-cols-[28px_44px_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-2.5 transition-colors hover:bg-[var(--surface-2)] sm:grid-cols-[28px_44px_minmax(0,1.3fr)_minmax(0,0.9fr)_54px_auto]",
          isCurrent && "bg-[var(--accent-soft)]/45",
          className,
        )}
      >
        <div className="flex items-center justify-center">
          {playing ? (
            <span className="flex h-5 items-end gap-[2px]" aria-label="Now playing">
              <i className="h-2 w-[2px] animate-pulse rounded-full bg-[var(--accent)]" />
              <i className="h-4 w-[2px] animate-pulse rounded-full bg-[var(--accent)] [animation-delay:120ms]" />
              <i className="h-3 w-[2px] animate-pulse rounded-full bg-[var(--accent)] [animation-delay:240ms]" />
            </span>
          ) : (
            <>
              <span
                className={cn(
                  "text-xs tabular-nums text-[var(--text-faint)] group-hover:hidden",
                  !index && "hidden",
                )}
              >
                {index !== undefined ? index + 1 : ""}
              </span>
              <button
                type="button"
                aria-label={playing ? `Pause ${track.title}` : `Play ${track.title}`}
                onClick={(event) => {
                  event.stopPropagation();
                  handlePlay();
                }}
                className={cn(
                  "hidden h-7 w-7 place-items-center rounded-full text-[var(--text)] transition-colors hover:bg-[var(--surface-3)] group-hover:grid",
                  !index && "grid",
                )}
              >
                {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
              </button>
            </>
          )}
        </div>

        <Artwork
          kind="track"
          id={track.id}
          hasArtwork={track.hasArtwork}
          alt={`${track.album} artwork`}
          className="h-11 w-11 rounded-lg"
          iconSize={17}
        />

        <div className="min-w-0">
          <p
            className={cn(
              "line-clamp-1 text-sm font-semibold",
              isCurrent ? "text-[var(--accent)]" : "text-[var(--text)]",
            )}
          >
            {track.title}
          </p>
          <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-muted)]">
            {track.artist}
          </p>
        </div>

        <p className="hidden line-clamp-1 text-xs text-[var(--text-muted)] sm:block">
          {metaText ?? (showAlbum ? track.album : "")}
        </p>

        <span className="hidden text-right text-xs tabular-nums text-[var(--text-faint)] sm:block">
          {formatTime(track.duration)}
        </span>

        <div className="flex items-center gap-0.5" onClick={(event) => event.stopPropagation()}>
          <IconButton
            label={track.favorite ? "Remove from favorites" : "Add to favorites"}
            size="sm"
            active={track.favorite}
            onClick={() => void toggleFavorite(track.id)}
            className={cn(!track.favorite && "opacity-0 group-hover:opacity-100 focus:opacity-100")}
          >
            <Heart size={15} fill={track.favorite ? "currentColor" : "none"} />
          </IconButton>

          <div className="relative" ref={menuRef}>
            <IconButton
              label="Track options"
              size="sm"
              onClick={() => setMenuOpen((open) => !open)}
              className="opacity-0 group-hover:opacity-100 focus:opacity-100"
            >
              <MoreHorizontal size={17} />
            </IconButton>
            {menuOpen ? (
              <div className="surface absolute right-0 top-9 z-30 w-52 rounded-xl p-1.5 shadow-[var(--shadow-soft)]">
                <MenuItem
                  icon={ListStart}
                  label="Play next"
                  onClick={() => {
                    playNext([track.id]);
                    setMenuOpen(false);
                    toast("Added to play next");
                  }}
                />
                <MenuItem
                  icon={ListPlus}
                  label="Add to queue"
                  onClick={() => {
                    addToQueue([track.id]);
                    setMenuOpen(false);
                    toast("Added to queue");
                  }}
                />
                <MenuItem
                  icon={Pencil}
                  label="Edit details"
                  onClick={() => {
                    setMenuOpen(false);
                    openEditTrack(track.id);
                  }}
                />
                {onRemoveFromPlaylist ? (
                  <MenuItem
                    icon={X}
                    label="Remove from playlist"
                    onClick={() => {
                      setMenuOpen(false);
                      onRemoveFromPlaylist();
                    }}
                  />
                ) : null}
                <div className="my-1 h-px bg-[var(--border)]" />
                <MenuItem
                  icon={Trash2}
                  label="Delete from library"
                  danger
                  onClick={() => {
                    setMenuOpen(false);
                    setConfirmOpen(true);
                  }}
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={`Delete "${track.title}"?`}
        description="This removes the track from your library, playlists, and queue."
        confirmLabel="Delete track"
        onConfirm={async () => {
          await deleteTrack(track.id);
          toast(`Deleted "${track.title}"`);
        }}
      />
    </>
  );
}

function MenuItem({
  icon: Icon,
  label,
  onClick,
  danger = false,
}: {
  icon: typeof ListPlus;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors",
        danger
          ? "text-[var(--danger)] hover:bg-[rgba(227,107,107,0.1)]"
          : "text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]",
      )}
    >
      <Icon size={14} />
      {label}
    </button>
  );
}
