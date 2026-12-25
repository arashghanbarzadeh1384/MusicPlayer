import { db } from "@/lib/db";
import type {
  Playlist,
  PlaylistPatch,
  PlaylistRecord,
  Track,
  TrackPatch,
  TrackRecord,
} from "@/lib/types";
import { createId } from "@/lib/utils";

function withoutBlobs(record: TrackRecord): Track {
  const { audioBlob: _audioBlob, artworkBlob: _artworkBlob, ...track } = record;
  void _audioBlob;
  void _artworkBlob;
  return track;
}

function playlistWithoutCover(record: PlaylistRecord): Playlist {
  const { coverBlob: _coverBlob, ...playlist } = record;
  void _coverBlob;
  return playlist;
}

export const trackRepository = {
  async list(): Promise<Track[]> {
    const records = await db.tracks.orderBy("addedAt").reverse().toArray();
    return records.map(withoutBlobs);
  },

  async get(id: string): Promise<Track | undefined> {
    const record = await db.tracks.get(id);
    return record ? withoutBlobs(record) : undefined;
  },

  async getRecord(id: string): Promise<TrackRecord | undefined> {
    return db.tracks.get(id);
  },

  async getAudioBlob(id: string): Promise<Blob | undefined> {
    return (await db.tracks.get(id))?.audioBlob;
  },

  async getArtworkBlob(id: string): Promise<Blob | undefined> {
    return (await db.tracks.get(id))?.artworkBlob;
  },

  async add(record: TrackRecord): Promise<void> {
    await db.tracks.add(record);
  },

  async update(id: string, patch: TrackPatch): Promise<Track | undefined> {
    await db.tracks.update(id, {
      ...patch,
      updatedAt: Date.now(),
    });
    return this.get(id);
  },

  async setFavorite(id: string, favorite: boolean): Promise<void> {
    await db.tracks.update(id, { favorite, updatedAt: Date.now() });
  },

  async setArtwork(id: string, artworkBlob?: Blob): Promise<void> {
    await db.tracks.update(id, {
      artworkBlob,
      hasArtwork: Boolean(artworkBlob),
      updatedAt: Date.now(),
    });
  },

  async recordPlay(id: string): Promise<void> {
    const now = Date.now();
    await db.transaction("rw", db.tracks, db.history, async () => {
      const track = await db.tracks.get(id);
      if (!track) return;
      await db.tracks.update(id, {
        playCount: track.playCount + 1,
        lastPlayedAt: now,
      });
      await db.history.add({ trackId: id, playedAt: now });
    });
  },

  async remove(id: string): Promise<void> {
    await db.transaction("rw", db.tracks, db.playlists, db.history, async () => {
      await db.tracks.delete(id);
      await db.history.where("trackId").equals(id).delete();
      const playlists = await db.playlists.toArray();
      const affected = playlists.filter((playlist) =>
        playlist.trackIds.includes(id),
      );
      if (affected.length > 0) {
        await db.playlists.bulkPut(
          affected.map((playlist) => ({
            ...playlist,
            trackIds: playlist.trackIds.filter((trackId) => trackId !== id),
            updatedAt: Date.now(),
          })),
        );
      }
    });
  },

  async clear(): Promise<void> {
    await db.transaction("rw", db.tracks, db.history, async () => {
      await db.tracks.clear();
      await db.history.clear();
    });
  },

  async hashes(): Promise<Set<string>> {
    const records = await db.tracks.toCollection().primaryKeys();
    void records;
    const all = await db.tracks.toArray();
    return new Set(all.map((track) => track.fileHash));
  },
};

export const playlistRepository = {
  async list(): Promise<Playlist[]> {
    const records = await db.playlists.orderBy("updatedAt").reverse().toArray();
    return records.map(playlistWithoutCover);
  },

  async get(id: string): Promise<Playlist | undefined> {
    const record = await db.playlists.get(id);
    return record ? playlistWithoutCover(record) : undefined;
  },

  async getRecord(id: string): Promise<PlaylistRecord | undefined> {
    return db.playlists.get(id);
  },

  async getCoverBlob(id: string): Promise<Blob | undefined> {
    return (await db.playlists.get(id))?.coverBlob;
  },

  async restore(playlist: Playlist): Promise<void> {
    const existing = await db.playlists.get(playlist.id);
    await db.playlists.put({
      ...playlist,
      coverBlob: existing?.coverBlob,
      hasCover: existing?.hasCover ?? false,
    });
  },

  async create(
    input: Pick<Playlist, "name" | "description"> & { trackIds?: string[] },
  ): Promise<Playlist> {
    const now = Date.now();
    const record: PlaylistRecord = {
      id: createId("playlist"),
      name: input.name,
      description: input.description,
      trackIds: input.trackIds ?? [],
      favorite: false,
      hasCover: false,
      createdAt: now,
      updatedAt: now,
    };
    await db.playlists.add(record);
    return playlistWithoutCover(record);
  },

  async update(id: string, patch: PlaylistPatch): Promise<Playlist | undefined> {
    await db.playlists.update(id, { ...patch, updatedAt: Date.now() });
    return this.get(id);
  },

  async setCover(id: string, coverBlob?: Blob): Promise<void> {
    await db.playlists.update(id, {
      coverBlob,
      hasCover: Boolean(coverBlob),
      updatedAt: Date.now(),
    });
  },

  async setTrackIds(id: string, trackIds: string[]): Promise<void> {
    await db.playlists.update(id, { trackIds, updatedAt: Date.now() });
  },

  async touch(id: string): Promise<void> {
    await db.playlists.update(id, { lastPlayedAt: Date.now() });
  },

  async remove(id: string): Promise<void> {
    await db.playlists.delete(id);
  },

  async clear(): Promise<void> {
    await db.playlists.clear();
  },
};

export const settingsRepository = {
  async get<T>(key: string): Promise<T | undefined> {
    const record = await db.settings.get(key);
    return record?.value as T | undefined;
  },

  async set(key: string, value: unknown): Promise<void> {
    await db.settings.put({ key, value });
  },
};
