import Dexie, { type Table } from "dexie";
import { DB_NAME } from "@/lib/config/constants";
import type {
  PlayHistoryEntry,
  PlaylistRecord,
  SettingRecord,
  TrackRecord,
} from "@/lib/types";

export class NoirDatabase extends Dexie {
  tracks!: Table<TrackRecord, string>;
  playlists!: Table<PlaylistRecord, string>;
  settings!: Table<SettingRecord, string>;
  history!: Table<PlayHistoryEntry, number>;

  constructor() {
    super(DB_NAME);
    this.version(1).stores({
      tracks:
        "id,title,artist,album,fileHash,addedAt,favorite,lastPlayedAt,playCount",
      playlists: "id,name,updatedAt,favorite",
      settings: "key",
      history: "++id,trackId,playedAt",
    });
  }
}

export const db = new NoirDatabase();
