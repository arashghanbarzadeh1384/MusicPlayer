import type { RepeatMode } from "@/lib/types";

export interface QueueSnapshot {
  baseQueue: string[];
  queue: string[];
  index: number;
  shuffle: boolean;
  repeat: RepeatMode;
}

export function shuffleIds(ids: string[]): string[] {
  const result = [...ids];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function buildPlayOrder(
  baseQueue: string[],
  currentId: string | null,
  shuffle: boolean,
): string[] {
  if (!shuffle) return [...baseQueue];
  const remaining = baseQueue.filter((id) => id !== currentId);
  const shuffled = shuffleIds(remaining);
  return currentId ? [currentId, ...shuffled] : shuffled;
}

export function createQueue(
  trackIds: string[],
  startId: string,
  shuffle: boolean,
): QueueSnapshot {
  const baseQueue = [...trackIds];
  const queue = buildPlayOrder(baseQueue, startId, shuffle);
  const index = Math.max(0, queue.indexOf(startId));
  return { baseQueue, queue, index, shuffle, repeat: "off" };
}

export function getNextIndex(
  snapshot: QueueSnapshot,
  auto: boolean,
): number | null {
  if (snapshot.queue.length === 0) return null;
  if (auto && snapshot.repeat === "one") return snapshot.index;
  if (snapshot.index < snapshot.queue.length - 1) return snapshot.index + 1;
  if (snapshot.repeat === "all") return 0;
  return null;
}

export function getPreviousIndex(snapshot: QueueSnapshot): number | null {
  if (snapshot.queue.length === 0) return null;
  if (snapshot.index > 0) return snapshot.index - 1;
  if (snapshot.repeat === "all") return snapshot.queue.length - 1;
  return null;
}

export function insertAfterCurrent(
  queue: string[],
  index: number,
  ids: string[],
): string[] {
  const next = [...queue];
  next.splice(index + 1, 0, ...ids);
  return next;
}

export function removeQueueItem(
  queue: string[],
  index: number,
): { queue: string[]; index: number } {
  if (index < 0 || index >= queue.length) return { queue, index };
  const next = queue.filter((_, itemIndex) => itemIndex !== index);
  if (next.length === 0) return { queue: [], index: -1 };
  return {
    queue: next,
    index: Math.min(index, next.length - 1),
  };
}
