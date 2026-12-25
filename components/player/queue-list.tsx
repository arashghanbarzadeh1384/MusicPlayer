"use client";

import { ListMusic, Play, X } from "lucide-react";
import { Artwork } from "@/components/ui/artwork";
import { IconButton } from "@/components/ui/icon-button";
import { useLibraryStore } from "@/lib/library/library-store";
import { usePlayerStore } from "@/lib/player/player-store";
import { useUIStore } from "@/lib/ui/ui-store";
import { cn, formatTime } from "@/lib/utils";

interface QueueListProps {
  className?: string;
  emptyMessage?: string;
}

export function QueueList({
  className = "",
  emptyMessage = "Your queue is empty.",
}: QueueListProps) {
  const queue = usePlayerStore((state) => state.queue);
  const queueIndex = usePlayerStore((state) => state.queueIndex);
  const playQueueIndex = usePlayerStore((state) => state.playQueueIndex);
  const removeFromQueue = usePlayerStore((state) => state.removeFromQueue);
  const tracks = useLibraryStore((state) => state.tracks);
  const toast = useUIStore((state) => state.toast);
  const trackMap = new Map(tracks.map((track) => [track.id, track]));
  const items = queue
    .map((id, index) => ({ track: trackMap.get(id), index }))
    .filter(
      (item): item is { track: NonNullable<typeof item.track>; index: number } =>
        Boolean(item.track),
    );

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <ListMusic size={24} className="text-[var(--text-faint)]" />
        <p className="mt-3 text-sm text-[var(--text-muted)]">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-1", className)}>
      {items.map(({ track, index }) => {
        const isCurrent = index === queueIndex;
        return (
          <div
            key={`${track.id}-${index}`}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors",
              isCurrent
                ? "bg-[var(--accent-soft)]"
                : "hover:bg-[var(--surface-2)]",
            )}
          >
            <button
              type="button"
              aria-label={`Play ${track.title}`}
              onClick={() => void playQueueIndex(index)}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[var(--text-faint)] transition-colors hover:bg-[var(--surface-3)] hover:text-[var(--text)]"
            >
              {isCurrent ? (
                <Play size={13} fill="currentColor" className="text-[var(--accent)]" />
              ) : (
                <span className="text-[11px] tabular-nums group-hover:hidden">
                  {index + 1}
                </span>
              )}
              {!isCurrent ? (
                <Play
                  size={13}
                  fill="currentColor"
                  className="hidden group-hover:block"
                />
              ) : null}
            </button>
            <Artwork
              kind="track"
              id={track.id}
              hasArtwork={track.hasArtwork}
              alt=""
              className="h-10 w-10 rounded-lg"
              iconSize={16}
            />
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "line-clamp-1 text-xs font-semibold",
                  isCurrent ? "text-[var(--accent)]" : "text-[var(--text)]",
                )}
              >
                {track.title}
              </p>
              <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--text-muted)]">
                {track.artist}
              </p>
            </div>
            <span className="text-[11px] tabular-nums text-[var(--text-faint)]">
              {formatTime(track.duration)}
            </span>
            <IconButton
              label={`Remove ${track.title} from queue`}
              size="sm"
              onClick={async () => {
                await removeFromQueue(index);
                toast("Removed from queue");
              }}
              className="opacity-0 group-hover:opacity-100 focus:opacity-100"
            >
              <X size={14} />
            </IconButton>
          </div>
        );
      })}
    </div>
  );
}
