"use client";

import { useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { TrackRow } from "@/components/ui/track-row";
import { TRACK_ROW_HEIGHT } from "@/lib/config/constants";
import type { Track } from "@/lib/types";

interface TrackListProps {
  tracks: Track[];
  contextIds?: string[];
  showAlbum?: boolean;
  showIndex?: boolean;
  metaMode?: "album" | "plays" | "lastPlayed";
  virtualize?: boolean;
  reorderable?: boolean;
  onReorder?: (from: number, to: number) => void;
  onRemoveFromPlaylist?: (trackId: string) => void;
}

export function TrackList({
  tracks,
  contextIds,
  showAlbum = true,
  showIndex = false,
  metaMode,
  virtualize = true,
  reorderable = false,
  onReorder,
  onRemoveFromPlaylist,
}: TrackListProps) {
  const ids = contextIds ?? tracks.map((track) => track.id);
  const metaFor = (track: Track): string | undefined => {
    if (metaMode === "plays") {
      return `${track.playCount} ${track.playCount === 1 ? "play" : "plays"}`;
    }
    if (metaMode === "lastPlayed") {
      return track.lastPlayedAt
        ? new Intl.DateTimeFormat("en", {
            month: "short",
            day: "numeric",
          }).format(new Date(track.lastPlayedAt))
        : "Never played";
    }
    return undefined;
  };
  const shouldVirtualize = virtualize && tracks.length > 60 && !reorderable;
  const parentRef = useRef<HTMLDivElement>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const virtualizer = useVirtualizer({
    count: shouldVirtualize ? tracks.length : 0,
    getScrollElement: () => parentRef.current,
    estimateSize: () => TRACK_ROW_HEIGHT,
    overscan: 8,
  });

  if (shouldVirtualize) {
    return (
      <div
        ref={parentRef}
        className="hide-scrollbar h-[min(68vh,680px)] overflow-y-auto"
      >
        <div
          className="relative w-full"
          style={{ height: `${virtualizer.getTotalSize()}px` }}
        >
          {virtualizer.getVirtualItems().map((virtualRow) => {
            const track = tracks[virtualRow.index];
            return (
              <div
                key={track.id}
                className="absolute left-0 top-0 w-full"
                style={{ transform: `translateY(${virtualRow.start}px)` }}
              >
                <TrackRow
                  track={track}
                  contextIds={ids}
                  index={showIndex ? virtualRow.index : undefined}
                  showAlbum={showAlbum}
                  metaText={metaFor(track)}
                />
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div>
      {tracks.map((track, index) => (
        <div
          key={track.id}
          onDragOver={(event) => {
            if (reorderable) event.preventDefault();
          }}
          onDrop={(event) => {
            if (!reorderable || dragIndex === null) return;
            event.preventDefault();
            if (dragIndex !== index) onReorder?.(dragIndex, index);
            setDragIndex(null);
          }}
        >
          <TrackRow
            track={track}
            contextIds={ids}
            index={showIndex ? index : undefined}
            showAlbum={showAlbum}
            metaText={metaFor(track)}
            draggable={reorderable}
            onDragStart={reorderable ? () => setDragIndex(index) : undefined}
            onDragEnd={reorderable ? () => setDragIndex(null) : undefined}
            onRemoveFromPlaylist={
              onRemoveFromPlaylist
                ? () => onRemoveFromPlaylist(track.id)
                : undefined
            }
          />
        </div>
      ))}
    </div>
  );
}
