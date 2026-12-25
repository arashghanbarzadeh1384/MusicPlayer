"use client";

import { create } from "zustand";
import { invalidateArtwork } from "@/lib/media/artwork-cache";
import { playlistRepository } from "@/lib/library/repository";
import {
  parsePlaylistText,
  serializePlaylistJson,
  serializePlaylistM3u,
} from "@/lib/playlists/service";
import type {
  Playlist,
  PlaylistPatch,
  Track,
} from "@/lib/types";

interface PlaylistState {
  playlists: Playlist[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  refresh: () => Promise<void>;
  createPlaylist: (name: string, description?: string) => Promise<Playlist>;
  updatePlaylist: (id: string, patch: PlaylistPatch) => Promise<void>;
  deletePlaylist: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  addTracks: (id: string, trackIds: string[]) => Promise<void>;
  removeTrack: (id: string, trackId: string) => Promise<void>;
  reorderTrack: (id: string, from: number, to: number) => Promise<void>;
  setCover: (id: string, cover?: Blob) => Promise<void>;
  touch: (id: string) => Promise<void>;
  importPlaylist: (
    file: File,
    tracks: Track[],
  ) => Promise<{ playlist: Playlist; matched: number; total: number }>;
  exportPlaylist: (
    id: string,
    tracks: Track[],
    format: "json" | "m3u",
  ) => { blob: Blob; fileName: string } | null;
  restorePlaylists: (playlists: Playlist[]) => Promise<number>;
  clearPlaylists: () => Promise<void>;
}

export const usePlaylistStore = create<PlaylistState>((set, get) => ({
  playlists: [],
  hydrated: false,

  hydrate: async () => {
    const playlists = await playlistRepository.list();
    set({ playlists, hydrated: true });
  },

  refresh: async () => {
    const playlists = await playlistRepository.list();
    set({ playlists });
  },

  createPlaylist: async (name, description = "") => {
    const playlist = await playlistRepository.create({ name, description });
    await get().refresh();
    return playlist;
  },

  updatePlaylist: async (id, patch) => {
    await playlistRepository.update(id, patch);
    await get().refresh();
  },

  deletePlaylist: async (id) => {
    await playlistRepository.remove(id);
    invalidateArtwork(`playlist:${id}`);
    await get().refresh();
  },

  toggleFavorite: async (id) => {
    const playlist = get().playlists.find((item) => item.id === id);
    if (!playlist) return;
    await playlistRepository.update(id, { favorite: !playlist.favorite });
    await get().refresh();
  },

  addTracks: async (id, trackIds) => {
    const playlist = get().playlists.find((item) => item.id === id);
    if (!playlist) return;
    const next = [...new Set([...playlist.trackIds, ...trackIds])];
    await playlistRepository.setTrackIds(id, next);
    await get().refresh();
  },

  removeTrack: async (id, trackId) => {
    const playlist = get().playlists.find((item) => item.id === id);
    if (!playlist) return;
    await playlistRepository.setTrackIds(
      id,
      playlist.trackIds.filter((item) => item !== trackId),
    );
    await get().refresh();
  },

  reorderTrack: async (id, from, to) => {
    const playlist = get().playlists.find((item) => item.id === id);
    if (!playlist) return;
    if (
      from < 0 ||
      to < 0 ||
      from >= playlist.trackIds.length ||
      to >= playlist.trackIds.length ||
      from === to
    ) {
      return;
    }
    const trackIds = [...playlist.trackIds];
    const [moved] = trackIds.splice(from, 1);
    trackIds.splice(to, 0, moved);
    await playlistRepository.setTrackIds(id, trackIds);
    await get().refresh();
  },

  setCover: async (id, cover) => {
    await playlistRepository.setCover(id, cover);
    invalidateArtwork(`playlist:${id}`);
    await get().refresh();
  },

  touch: async (id) => {
    await playlistRepository.touch(id);
    await get().refresh();
  },

  importPlaylist: async (file, tracks) => {
    const text = await file.text();
    const parsed = parsePlaylistText(text, file.name, tracks);
    const playlist = await playlistRepository.create({
      name: parsed.name,
      description: parsed.description,
      trackIds: parsed.trackIds,
    });
    if (parsed.favorite) {
      await playlistRepository.update(playlist.id, { favorite: true });
    }
    await get().refresh();
    const created = get().playlists.find((item) => item.id === playlist.id) ?? playlist;
    return {
      playlist: created,
      matched: parsed.trackIds.length,
      total: parsed.trackIds.length,
    };
  },

  exportPlaylist: (id, tracks, format) => {
    const playlist = get().playlists.find((item) => item.id === id);
    if (!playlist) return null;
    const safeName = playlist.name.replace(/[^\w\s-]/g, "").trim() || "playlist";
    if (format === "json") {
      return {
        blob: new Blob([serializePlaylistJson(playlist, tracks)], {
          type: "application/json",
        }),
        fileName: `${safeName}.noir-playlist.json`,
      };
    }
    return {
      blob: new Blob([serializePlaylistM3u(playlist, tracks)], {
        type: "audio/x-mpegurl;charset=utf-8",
      }),
      fileName: `${safeName}.m3u8`,
    };
  },

  restorePlaylists: async (playlists) => {
    for (const playlist of playlists) {
      await playlistRepository.restore(playlist);
    }
    await get().refresh();
    return playlists.length;
  },

  clearPlaylists: async () => {
    await playlistRepository.clear();
    await get().refresh();
  },
}));
