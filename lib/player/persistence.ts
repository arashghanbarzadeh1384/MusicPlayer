import { PLAYER_STATE_KEY } from "@/lib/config/constants";
import type { RepeatMode } from "@/lib/types";

export interface PersistedPlayerState {
  currentTrackId: string | null;
  baseQueue: string[];
  queue: string[];
  queueIndex: number;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  muted: boolean;
  currentTime: number;
  playbackRate: number;
}

export const defaultPlayerState: PersistedPlayerState = {
  currentTrackId: null,
  baseQueue: [],
  queue: [],
  queueIndex: -1,
  shuffle: false,
  repeat: "all",
  volume: 0.82,
  muted: false,
  currentTime: 0,
  playbackRate: 1,
};

function isRepeatMode(value: unknown): value is RepeatMode {
  return value === "off" || value === "one" || value === "all";
}

export function loadPlayerState(): PersistedPlayerState {
  if (typeof window === "undefined") return defaultPlayerState;
  try {
    const raw = window.localStorage.getItem(PLAYER_STATE_KEY);
    if (!raw) return defaultPlayerState;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return defaultPlayerState;
    const value = parsed as Partial<PersistedPlayerState>;
    const queue = Array.isArray(value.queue)
      ? value.queue.filter((id): id is string => typeof id === "string")
      : [];
    const baseQueue = Array.isArray(value.baseQueue)
      ? value.baseQueue.filter((id): id is string => typeof id === "string")
      : queue;
    const queueIndex =
      typeof value.queueIndex === "number" && queue.length > 0
        ? Math.max(0, Math.min(value.queueIndex, queue.length - 1))
        : -1;
    return {
      currentTrackId:
        typeof value.currentTrackId === "string" ? value.currentTrackId : null,
      baseQueue,
      queue,
      queueIndex,
      shuffle: Boolean(value.shuffle),
      repeat: isRepeatMode(value.repeat) ? value.repeat : defaultPlayerState.repeat,
      volume:
        typeof value.volume === "number"
          ? Math.max(0, Math.min(1, value.volume))
          : defaultPlayerState.volume,
      muted: Boolean(value.muted),
      currentTime:
        typeof value.currentTime === "number" && value.currentTime >= 0
          ? value.currentTime
          : 0,
      playbackRate:
        typeof value.playbackRate === "number"
          ? Math.max(0.5, Math.min(2, value.playbackRate))
          : 1,
    };
  } catch {
    return defaultPlayerState;
  }
}

export function savePlayerState(state: PersistedPlayerState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PLAYER_STATE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable in private browsing; playback still works.
  }
}
