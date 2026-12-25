"use client";

import Link from "next/link";
import { ListMusic, Play, Repeat, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { QueueList } from "@/components/player/queue-list";
import { useLibraryStore } from "@/lib/library/library-store";
import { getTracksByIds, getTotalDuration } from "@/lib/library/selectors";
import { usePlayerStore } from "@/lib/player/player-store";
import { useUIStore } from "@/lib/ui/ui-store";
import { formatLongDuration } from "@/lib/utils";

export function QueueView() {
  const tracks = useLibraryStore((state) => state.tracks);
  const hydrated = useLibraryStore((state) => state.hydrated);
  const queue = usePlayerStore((state) => state.queue);
  const queueIndex = usePlayerStore((state) => state.queueIndex);
  const repeat = usePlayerStore((state) => state.repeat);
  const setRepeat = usePlayerStore((state) => state.setRepeat);
  const clearQueue = usePlayerStore((state) => state.clearQueue);
  const toast = useUIStore((state) => state.toast);
  const queueTracks = getTracksByIds(tracks, queue);
  const upcoming = queue.slice(queueIndex + 1);

  if (!hydrated) return <PageSkeleton />;

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="Playback"
        title="Queue"
        description={
          queue.length > 0
            ? `${queue.length} ${queue.length === 1 ? "track" : "tracks"} · ${formatLongDuration(
                getTotalDuration(queueTracks),
              )}`
            : "Tracks you add to the queue will appear here."
        }
        actions={
          <>
            {queue.length > 0 ? (
              <Button
                variant={repeat === "all" ? "primary" : "secondary"}
                onClick={() => setRepeat(repeat === "all" ? "off" : "all")}
                title={
                  repeat === "all"
                    ? "Queue loops back to the first track"
                    : "Enable queue loop"
                }
              >
                <Repeat size={15} />
                {repeat === "all" ? "Loop queue: On" : "Loop queue: Off"}
              </Button>
            ) : null}
            <Link href="/now-playing">
              <Button variant="secondary">
                <Play size={15} fill="currentColor" />
                Now playing
              </Button>
            </Link>
            {queue.length > 1 ? (
              <Button
                variant="ghost"
                onClick={() => {
                  clearQueue();
                  toast("Queue cleared");
                }}
              >
                <Trash2 size={15} />
                Clear queue
              </Button>
            ) : null}
          </>
        }
      />

      {queue.length === 0 ? (
        <EmptyState
          icon={ListMusic}
          title="Your queue is empty"
          description="Play a track, add music from any track menu, or choose Play next to shape what comes after."
          action={
            <Link href="/songs">
              <Button>Browse all songs</Button>
            </Link>
          }
        />
      ) : (
        <div className="surface rounded-2xl p-2">
          <QueueList />
          {upcoming.length === 0 ? (
            <p className="px-4 pb-3 pt-2 text-[11px] text-[var(--text-faint)]">
              Nothing else is queued. Add tracks from any song menu or play an
              album or playlist to continue.
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
