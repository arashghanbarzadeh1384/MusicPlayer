"use client";

import { create } from "zustand";
import { importAudioFiles } from "@/lib/library/import-service";
import { clearArtworkCache, invalidateArtwork } from "@/lib/media/artwork-cache";
import { trackRepository } from "@/lib/library/repository";
import { requestPersistentStorage } from "@/lib/library/storage";
import type {
  ImportProgress,
  ImportSummary,
  LibraryBackup,
  Track,
  TrackPatch,
} from "@/lib/types";

interface LibraryState {
  tracks: Track[];
  hydrated: boolean;
  importing: boolean;
  hydrate: () => Promise<void>;
  refresh: () => Promise<void>;
  importFiles: (
    files: File[],
    onProgress?: (progress: ImportProgress) => void,
  ) => Promise<ImportSummary>;
  updateTrack: (id: string, patch: TrackPatch) => Promise<void>;
  deleteTrack: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  recordPlay: (id: string) => Promise<void>;
  setArtwork: (id: string, artwork?: Blob) => Promise<void>;
  clearLibrary: () => Promise<void>;
  restoreMetadata: (backup: LibraryBackup) => Promise<number>;
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  tracks: [],
  hydrated: false,
  importing: false,

  hydrate: async () => {
    const tracks = await trackRepository.list();
    set({ tracks, hydrated: true });
  },

  refresh: async () => {
    const tracks = await trackRepository.list();
    set({ tracks });
  },

  importFiles: async (files, onProgress) => {
    set({ importing: true });
    try {
      void requestPersistentStorage();
      const summary = await importAudioFiles(files, onProgress);
      await get().refresh();
      return summary;
    } finally {
      set({ importing: false });
    }
  },

  updateTrack: async (id, patch) => {
    await trackRepository.update(id, patch);
    await get().refresh();
  },

  deleteTrack: async (id) => {
    await trackRepository.remove(id);
    invalidateArtwork(`track:${id}`);
    await get().refresh();
  },

  toggleFavorite: async (id) => {
    const current = get().tracks.find((track) => track.id === id);
    if (!current) return;
    const favorite = !current.favorite;
    set((state) => ({
      tracks: state.tracks.map((track) =>
        track.id === id ? { ...track, favorite } : track,
      ),
    }));
    try {
      await trackRepository.setFavorite(id, favorite);
    } catch {
      await get().refresh();
    }
  },

  recordPlay: async (id) => {
    await trackRepository.recordPlay(id);
    await get().refresh();
  },

  setArtwork: async (id, artwork) => {
    await trackRepository.setArtwork(id, artwork);
    invalidateArtwork(`track:${id}`);
    await get().refresh();
  },

  clearLibrary: async () => {
    await trackRepository.clear();
    clearArtworkCache();
    await get().refresh();
  },

  restoreMetadata: async (backup) => {
    const currentTracks = get().tracks;
    let restored = 0;
    for (const backupTrack of backup.tracks) {
      const match =
        currentTracks.find((track) => track.id === backupTrack.id) ??
        currentTracks.find((track) => track.fileHash === backupTrack.fileHash);
      if (!match) continue;
      await trackRepository.update(match.id, {
        title: backupTrack.title,
        artist: backupTrack.artist,
        album: backupTrack.album,
        albumArtist: backupTrack.albumArtist,
        genre: backupTrack.genre,
        year: backupTrack.year,
        trackNumber: backupTrack.trackNumber,
        discNumber: backupTrack.discNumber,
        lyrics: backupTrack.lyrics,
      });
      await trackRepository.setFavorite(match.id, backupTrack.favorite);
      restored += 1;
    }
    await get().refresh();
    return restored;
  },
}));
