"use client";

import { create } from "zustand";
import { audioEngine } from "@/lib/audio/engine";
import { trackRepository } from "@/lib/library/repository";
import {
  buildPlayOrder,
  createQueue,
  getNextIndex,
  getPreviousIndex,
  insertAfterCurrent,
  removeQueueItem,
} from "@/lib/player/queue";
import {
  loadPlayerState,
  savePlayerState,
} from "@/lib/player/persistence";
import type { RepeatMode, Track } from "@/lib/types";
import { clamp } from "@/lib/utils";

interface PlayerState {
  currentTrackId: string | null;
  baseQueue: string[];
  queue: string[];
  queueIndex: number;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  muted: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  playSessionId: number;
  error: string | null;
  hydrated: boolean;

  hydrate: (tracks: Track[]) => Promise<void>;
  playTrack: (trackId: string, contextIds?: string[]) => Promise<void>;
  playContext: (trackIds: string[], startIndex?: number) => Promise<void>;
  playQueueIndex: (index: number) => Promise<void>;
  togglePlay: () => Promise<void>;
  next: (auto?: boolean) => Promise<void>;
  previous: () => Promise<void>;
  seek: (seconds: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setRepeat: (mode: RepeatMode) => void;
  addToQueue: (trackIds: string[]) => void;
  playNext: (trackIds: string[]) => void;
  removeFromQueue: (index: number) => Promise<void>;
  clearQueue: () => void;
  setPlaybackRate: (rate: number) => void;
  reconcileTracks: (validIds: ReadonlySet<string>) => void;
  stop: () => void;
  dismissError: () => void;
}

async function startTrack(
  trackId: string,
  queue: string[],
  queueIndex: number,
  autoplay: boolean,
  startAt = 0,
): Promise<boolean> {
  const record = await trackRepository.getRecord(trackId);
  if (!record) {
    usePlayerStore.setState({
      error: "This track is no longer available in your library.",
      isPlaying: false,
      isLoading: false,
    });
    return false;
  }

  usePlayerStore.setState({
    currentTrackId: trackId,
    queue,
    queueIndex,
    currentTime: startAt,
    duration: record.duration,
    error: null,
    isLoading: true,
  });

  try {
    await audioEngine.load(record.audioBlob, startAt, trackId);
    if (autoplay) {
      await audioEngine.play();
      usePlayerStore.setState((state) => ({
        isPlaying: true,
        isLoading: false,
        playSessionId: state.playSessionId + 1,
      }));
    } else {
      usePlayerStore.setState({ isLoading: false });
    }
    return true;
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Playback could not be started.";
    usePlayerStore.setState({
      isPlaying: false,
      isLoading: false,
      error: message,
    });
    return false;
  }
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentTrackId: null,
  baseQueue: [],
  queue: [],
  queueIndex: -1,
  shuffle: false,
  repeat: "all",
  volume: 0.82,
  muted: false,
  isPlaying: false,
  isLoading: false,
  currentTime: 0,
  duration: 0,
  playbackRate: 1,
  playSessionId: 0,
  error: null,
  hydrated: false,

  hydrate: async (tracks) => {
    const persisted = loadPlayerState();
    const validIds = new Set(tracks.map((track) => track.id));
    let baseQueue = persisted.baseQueue.filter((id) => validIds.has(id));
    let queue = persisted.queue.filter((id) => validIds.has(id));
    let currentTrackId =
      persisted.currentTrackId && validIds.has(persisted.currentTrackId)
        ? persisted.currentTrackId
        : null;

    if (!currentTrackId && queue.length > 0) {
      currentTrackId = queue[0];
    }
    if (currentTrackId && !queue.includes(currentTrackId)) {
      queue = [currentTrackId, ...queue];
    }
    if (baseQueue.length === 0 && queue.length > 0) baseQueue = [...queue];

    const queueIndex = currentTrackId ? queue.indexOf(currentTrackId) : -1;

    set({
      currentTrackId,
      baseQueue,
      queue,
      queueIndex: queueIndex >= 0 ? queueIndex : -1,
      shuffle: persisted.shuffle,
      repeat: persisted.repeat,
      volume: persisted.volume,
      muted: persisted.muted,
      currentTime: persisted.currentTime,
      playbackRate: persisted.playbackRate,
      hydrated: true,
    });

    audioEngine.setVolume(persisted.volume);
    audioEngine.setMuted(persisted.muted);
    audioEngine.setPlaybackRate(persisted.playbackRate);

    if (currentTrackId) {
      await startTrack(
        currentTrackId,
        queue,
        Math.max(0, queueIndex),
        false,
        persisted.currentTime,
      );
    }
  },

  playTrack: async (trackId, contextIds) => {
    const state = get();
    if (
      state.currentTrackId === trackId &&
      audioEngine.getLoadedTrackId() === trackId
    ) {
      if (contextIds && contextIds.length > 0) {
        const snapshot = createQueue(contextIds, trackId, state.shuffle);
        set({
          baseQueue: snapshot.baseQueue,
          queue: snapshot.queue,
          queueIndex: snapshot.index,
        });
      }
      await get().togglePlay();
      return;
    }

    const baseQueue =
      contextIds && contextIds.length > 0
        ? contextIds.includes(trackId)
          ? contextIds
          : [trackId, ...contextIds]
        : [trackId];
    const snapshot = createQueue(baseQueue, trackId, state.shuffle);
    await startTrack(trackId, snapshot.queue, snapshot.index, true);
    set({
      baseQueue: snapshot.baseQueue,
      shuffle: snapshot.shuffle,
    });
  },

  playContext: async (trackIds, startIndex = 0) => {
    if (trackIds.length === 0) return;
    const safeIndex = Math.max(0, Math.min(startIndex, trackIds.length - 1));
    const startId = trackIds[safeIndex];
    const snapshot = createQueue(trackIds, startId, get().shuffle);
    set({ baseQueue: snapshot.baseQueue });
    await startTrack(startId, snapshot.queue, snapshot.index, true);
  },

  playQueueIndex: async (index) => {
    const state = get();
    if (index < 0 || index >= state.queue.length) return;
    await startTrack(state.queue[index], state.queue, index, true);
  },

  togglePlay: async () => {
    const state = get();
    if (!state.currentTrackId) {
      if (state.queue.length > 0) {
        const index = Math.max(0, state.queueIndex);
        await startTrack(state.queue[index], state.queue, index, true);
      }
      return;
    }
    if (audioEngine.getLoadedTrackId() === state.currentTrackId) {
      if (state.isPlaying) {
        audioEngine.pause();
        set({ isPlaying: false });
      } else {
        try {
          await audioEngine.play();
          set((current) => ({
            isPlaying: true,
            error: null,
            playSessionId: current.playSessionId + 1,
          }));
        } catch (error) {
          set({
            isPlaying: false,
            error:
              error instanceof Error
                ? error.message
                : "Playback could not be started.",
          });
        }
      }
      return;
    }
    await startTrack(
      state.currentTrackId,
      state.queue,
      Math.max(0, state.queueIndex),
      true,
      state.currentTime,
    );
  },

  next: async (auto = false) => {
    const state = get();
    if (state.queue.length === 0) return;
    if (auto && state.repeat === "one" && state.currentTrackId) {
      audioEngine.seek(0);
      try {
        await audioEngine.play();
        set({ isPlaying: true });
      } catch {
        set({ isPlaying: false });
      }
      return;
    }
    const nextIndex = getNextIndex(
      {
        baseQueue: state.baseQueue,
        queue: state.queue,
        index: state.queueIndex,
        shuffle: state.shuffle,
        repeat: state.repeat,
      },
      auto,
    );
    if (nextIndex === null) {
      audioEngine.pause();
      set({ isPlaying: false });
      return;
    }
    await startTrack(state.queue[nextIndex], state.queue, nextIndex, true);
  },

  previous: async () => {
    const state = get();
    if (state.currentTime > 3) {
      audioEngine.seek(0);
      set({ currentTime: 0 });
      return;
    }
    const previousIndex = getPreviousIndex({
      baseQueue: state.baseQueue,
      queue: state.queue,
      index: state.queueIndex,
      shuffle: state.shuffle,
      repeat: state.repeat,
    });
    if (previousIndex === null) {
      audioEngine.seek(0);
      set({ currentTime: 0 });
      return;
    }
    await startTrack(
      state.queue[previousIndex],
      state.queue,
      previousIndex,
      true,
    );
  },

  seek: (seconds) => {
    const duration = get().duration;
    const next = clamp(seconds, 0, duration || seconds);
    audioEngine.seek(next);
    set({ currentTime: next });
  },

  setVolume: (volume) => {
    const next = clamp(volume, 0, 1);
    audioEngine.setVolume(next);
    set({ volume: next, muted: next === 0 ? get().muted : false });
  },

  toggleMute: () => {
    const muted = !get().muted;
    audioEngine.setMuted(muted);
    set({ muted });
  },

  toggleShuffle: () => {
    const state = get();
    const shuffle = !state.shuffle;
    let queue = state.queue;
    let queueIndex = state.queueIndex;
    if (shuffle) {
      queue = buildPlayOrder(state.baseQueue, state.currentTrackId, true);
      queueIndex = state.currentTrackId ? Math.max(0, queue.indexOf(state.currentTrackId)) : 0;
    } else if (state.currentTrackId) {
      queue = [...state.baseQueue];
      if (!queue.includes(state.currentTrackId)) queue.unshift(state.currentTrackId);
      queueIndex = queue.indexOf(state.currentTrackId);
    } else {
      queue = [...state.baseQueue];
      queueIndex = -1;
    }
    set({ shuffle, queue, queueIndex });
  },

  cycleRepeat: () => {
    const current = get().repeat;
    const next: RepeatMode =
      current === "off" ? "all" : current === "all" ? "one" : "off";
    set({ repeat: next });
  },

  setRepeat: (mode) => {
    set({ repeat: mode });
  },

  addToQueue: (trackIds) => {
    if (trackIds.length === 0) return;
    const state = get();
    set({
      baseQueue: [...state.baseQueue, ...trackIds],
      queue: [...state.queue, ...trackIds],
    });
  },

  playNext: (trackIds) => {
    if (trackIds.length === 0) return;
    const state = get();
    const currentId = state.currentTrackId;
    const currentBaseIndex = currentId ? state.baseQueue.indexOf(currentId) : -1;
    const baseQueue =
      currentBaseIndex >= 0
        ? insertAfterCurrent(state.baseQueue, currentBaseIndex, trackIds)
        : [...state.baseQueue, ...trackIds];
    const queue =
      state.queueIndex >= 0
        ? insertAfterCurrent(state.queue, state.queueIndex, trackIds)
        : [...state.queue, ...trackIds];
    set({ baseQueue, queue });
  },

  removeFromQueue: async (index) => {
    const state = get();
    if (index < 0 || index >= state.queue.length) return;
    const removedId = state.queue[index];
    const result = removeQueueItem(state.queue, index);
    const baseQueue = [...state.baseQueue];
    const baseIndex = baseQueue.indexOf(removedId);
    if (baseIndex >= 0) baseQueue.splice(baseIndex, 1);

    if (index === state.queueIndex) {
      if (result.queue.length === 0) {
        audioEngine.pause();
        set({
          queue: [],
          baseQueue,
          queueIndex: -1,
          currentTrackId: null,
          isPlaying: false,
          currentTime: 0,
          duration: 0,
        });
        return;
      }
      const shouldPlay = state.isPlaying;
      set({
        queue: result.queue,
        baseQueue,
        queueIndex: result.index,
      });
      await startTrack(
        result.queue[result.index],
        result.queue,
        result.index,
        shouldPlay,
      );
      return;
    }

    set({
      queue: result.queue,
      baseQueue,
      queueIndex:
        index < state.queueIndex ? Math.max(0, state.queueIndex - 1) : state.queueIndex,
    });
  },

  clearQueue: () => {
    const state = get();
    if (!state.currentTrackId) {
      set({ queue: [], baseQueue: [], queueIndex: -1 });
      return;
    }
    set({
      queue: [state.currentTrackId],
      baseQueue: [state.currentTrackId],
      queueIndex: 0,
    });
  },

  setPlaybackRate: (rate) => {
    const next = clamp(rate, 0.5, 2);
    audioEngine.setPlaybackRate(next);
    set({ playbackRate: next });
  },

  reconcileTracks: (validIds) => {
    const state = get();
    const baseQueue = state.baseQueue.filter((id) => validIds.has(id));
    const queue = state.queue.filter((id) => validIds.has(id));
    if (state.currentTrackId && !validIds.has(state.currentTrackId)) {
      audioEngine.pause();
      set({
        currentTrackId: null,
        baseQueue,
        queue,
        queueIndex: -1,
        isPlaying: false,
        currentTime: 0,
        duration: 0,
      });
      return;
    }
    const queueIndex = state.currentTrackId
      ? queue.indexOf(state.currentTrackId)
      : -1;
    set({
      baseQueue,
      queue,
      queueIndex: queueIndex >= 0 ? queueIndex : -1,
    });
  },

  stop: () => {
    audioEngine.pause();
    set({
      isPlaying: false,
      currentTime: 0,
      currentTrackId: null,
      queueIndex: -1,
    });
  },

  dismissError: () => set({ error: null }),
}));

let engineUnsubscribe: (() => void) | null = null;

export function initPlayerEngine(): () => void {
  if (engineUnsubscribe) return engineUnsubscribe;
  const unsubscribe = audioEngine.subscribe((event) => {
    switch (event.type) {
      case "time":
        usePlayerStore.setState({ currentTime: event.currentTime });
        break;
      case "duration":
        if (Number.isFinite(event.duration) && event.duration > 0) {
          usePlayerStore.setState({ duration: event.duration });
        }
        break;
      case "play":
        usePlayerStore.setState({ isPlaying: true, isLoading: false });
        break;
      case "pause":
        usePlayerStore.setState({ isPlaying: false });
        break;
      case "loading":
        usePlayerStore.setState({ isLoading: event.loading });
        break;
      case "ended":
        void usePlayerStore.getState().next(true);
        break;
      case "error":
        usePlayerStore.setState({ error: event.message, isPlaying: false });
        break;
    }
  });
  engineUnsubscribe = () => {
    unsubscribe();
    engineUnsubscribe = null;
  };
  return engineUnsubscribe;
}

export function persistPlayerState(): void {
  const state = usePlayerStore.getState();
  savePlayerState({
    currentTrackId: state.currentTrackId,
    baseQueue: state.baseQueue,
    queue: state.queue,
    queueIndex: state.queueIndex,
    shuffle: state.shuffle,
    repeat: state.repeat,
    volume: state.volume,
    muted: state.muted,
    currentTime: state.currentTime,
    playbackRate: state.playbackRate,
  });
}
