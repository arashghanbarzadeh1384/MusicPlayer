"use client";

import { useEffect, type ReactNode } from "react";
import { PLAYER_STATE_KEY } from "@/lib/config/constants";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { useLibraryStore } from "@/lib/library/library-store";
import { usePlaylistStore } from "@/lib/playlists/playlist-store";
import {
  initPlayerEngine,
  persistPlayerState,
  usePlayerStore,
} from "@/lib/player/player-store";
import {
  resolveTheme,
  useSettingsStore,
} from "@/lib/settings/settings-store";

export function AppProvider({ children }: { children: ReactNode }) {
  useKeyboardShortcuts();
  const theme = useSettingsStore((state) => state.theme);

  useEffect(() => {
    let cancelled = false;
    let cleanupEngine: (() => void) | null = null;
    let cleanupSubscriptions: Array<() => void> = [];

    const initialize = async () => {
      useSettingsStore.getState().hydrate();
      await Promise.all([
        useLibraryStore.getState().hydrate(),
        usePlaylistStore.getState().hydrate(),
      ]);
      if (cancelled) return;

      cleanupEngine = initPlayerEngine();
      if (!useSettingsStore.getState().restoreSession) {
        try {
          window.localStorage.removeItem(PLAYER_STATE_KEY);
        } catch {
          // Playback still starts fresh if storage is unavailable.
        }
      }
      await usePlayerStore.getState().hydrate(useLibraryStore.getState().tracks);
      if (cancelled) return;

      cleanupSubscriptions.push(
        usePlayerStore.subscribe((state, previous) => {
          if (!state.hydrated) return;
          if (
            state.currentTrackId !== previous.currentTrackId ||
            state.queue !== previous.queue ||
            state.queueIndex !== previous.queueIndex ||
            state.shuffle !== previous.shuffle ||
            state.repeat !== previous.repeat ||
            state.volume !== previous.volume ||
            state.muted !== previous.muted ||
            state.playbackRate !== previous.playbackRate ||
            Math.abs(state.currentTime - previous.currentTime) > 1.5
          ) {
            persistPlayerState();
          }
        }),
        useLibraryStore.subscribe((state, previous) => {
          if (!state.hydrated || state.tracks === previous.tracks) return;
          usePlayerStore
            .getState()
            .reconcileTracks(new Set(state.tracks.map((track) => track.id)));
        }),
        usePlayerStore.subscribe((state, previous) => {
          if (
            state.playSessionId !== previous.playSessionId &&
            state.isPlaying &&
            state.currentTrackId
          ) {
            void useLibraryStore.getState().recordPlay(state.currentTrackId);
          }
        }),
      );
    };

    void initialize();
    return () => {
      cancelled = true;
      cleanupSubscriptions.forEach((cleanup) => cleanup());
      cleanupSubscriptions = [];
      cleanupEngine?.();
    };
  }, []);

  useEffect(() => {
    const apply = () => {
      document.documentElement.dataset.theme = resolveTheme(theme);
    };
    apply();
    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: light)");
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);

  const reduceMotion = useSettingsStore((state) => state.reduceMotion);
  useEffect(() => {
    document.documentElement.dataset.reduceMotion = String(reduceMotion);
  }, [reduceMotion]);

  return <>{children}</>;
}
