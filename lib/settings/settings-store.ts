"use client";

import { create } from "zustand";
import { audioEngine } from "@/lib/audio/engine";
import { EQ_PRESETS, SETTINGS_KEY } from "@/lib/config/constants";

export type ThemePreference = "dark" | "light" | "system";
export type VisualizerStyle = "bars" | "wave" | "mirror";

export interface Preferences {
  theme: ThemePreference;
  visualizerStyle: VisualizerStyle;
  visualizerSensitivity: number;
  eqEnabled: boolean;
  eqPreset: string;
  eqBands: number[];
  playbackRate: number;
  seekStep: number;
  restoreSession: boolean;
  reduceMotion: boolean;
}

const defaultPreferences: Preferences = {
  theme: "dark",
  visualizerStyle: "bars",
  visualizerSensitivity: 1,
  eqEnabled: false,
  eqPreset: "Flat",
  eqBands: [...EQ_PRESETS.Flat],
  playbackRate: 1,
  seekStep: 5,
  restoreSession: true,
  reduceMotion: false,
};

interface SettingsState extends Preferences {
  hydrated: boolean;
  hydrate: () => void;
  update: (patch: Partial<Preferences>) => void;
  setEqBand: (index: number, value: number) => void;
  applyEqPreset: (name: string) => void;
  reset: () => void;
}

function persistPreferences(preferences: Preferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(preferences));
  } catch {
    // Preferences remain active for the current session.
  }
}

function applyAudio(preferences: Preferences): void {
  audioEngine.setEq(preferences.eqEnabled, preferences.eqBands);
  audioEngine.setPlaybackRate(preferences.playbackRate);
}

function readPreferences(): Preferences {
  if (typeof window === "undefined") return defaultPreferences;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultPreferences;
    const parsed = JSON.parse(raw) as Partial<Preferences>;
    const eqBands = Array.isArray(parsed.eqBands)
      ? parsed.eqBands.map((value) =>
          typeof value === "number" ? Math.max(-12, Math.min(12, value)) : 0,
        )
      : [...defaultPreferences.eqBands];
    while (eqBands.length < 5) eqBands.push(0);
    return {
      ...defaultPreferences,
      ...parsed,
      eqBands: eqBands.slice(0, 5),
      theme:
        parsed.theme === "light" ||
        parsed.theme === "system" ||
        parsed.theme === "dark"
          ? parsed.theme
          : "dark",
      visualizerStyle:
        parsed.visualizerStyle === "wave" ||
        parsed.visualizerStyle === "mirror" ||
        parsed.visualizerStyle === "bars"
          ? parsed.visualizerStyle
          : "bars",
    };
  } catch {
    return defaultPreferences;
  }
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...defaultPreferences,
  hydrated: false,

  hydrate: () => {
    const preferences = readPreferences();
    set({ ...preferences, hydrated: true });
    applyAudio(preferences);
  },

  update: (patch) => {
    const state = get();
    const next: Preferences = {
      ...state,
      ...patch,
    };
    set(patch);
    persistPreferences(next);
    applyAudio(next);
  },

  setEqBand: (index, value) => {
    const state = get();
    const bands = [...state.eqBands];
    bands[index] = Math.max(-12, Math.min(12, value));
    const next = { ...state, eqBands: bands, eqPreset: "Custom" };
    set({ eqBands: bands, eqPreset: "Custom" });
    persistPreferences(next);
    applyAudio(next);
  },

  applyEqPreset: (name) => {
    const bands = EQ_PRESETS[name];
    if (!bands) return;
    const state = get();
    const next = { ...state, eqBands: [...bands], eqPreset: name };
    set({ eqBands: [...bands], eqPreset: name });
    persistPreferences(next);
    applyAudio(next);
  },

  reset: () => {
    set({ ...defaultPreferences, hydrated: true });
    persistPreferences(defaultPreferences);
    applyAudio(defaultPreferences);
  },
}));

export function resolveTheme(theme: ThemePreference): "dark" | "light" {
  if (theme !== "system") return theme;
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}
