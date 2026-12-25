export type RepeatMode = "off" | "one" | "all";

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  albumArtist?: string;
  duration: number;
  genre?: string;
  year?: number;
  trackNumber?: number;
  discNumber?: number;
  lyrics?: string;
  fileName: string;
  mimeType: string;
  size: number;
  fileHash: string;
  hasArtwork: boolean;
  favorite: boolean;
  playCount: number;
  lastPlayedAt?: number;
  addedAt: number;
  updatedAt: number;
}

export interface TrackRecord extends Track {
  audioBlob: Blob;
  artworkBlob?: Blob;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  favorite: boolean;
  hasCover: boolean;
  createdAt: number;
  updatedAt: number;
  lastPlayedAt?: number;
}

export interface PlaylistRecord extends Playlist {
  coverBlob?: Blob;
}

export interface PlayHistoryEntry {
  id?: number;
  trackId: string;
  playedAt: number;
}

export interface SettingRecord {
  key: string;
  value: unknown;
}

export interface AlbumSummary {
  key: string;
  name: string;
  artist: string;
  year?: number;
  trackCount: number;
  duration: number;
  lastPlayedAt?: number;
  representativeTrackId: string;
  hasArtwork: boolean;
}

export interface ArtistSummary {
  name: string;
  trackCount: number;
  albumCount: number;
  playCount: number;
  lastPlayedAt?: number;
  representativeTrackId: string;
  hasArtwork: boolean;
}

export interface ImportProgress {
  id: string;
  fileName: string;
  status: "queued" | "reading" | "importing" | "done" | "duplicate" | "error";
  message?: string;
}

export interface ImportSummary {
  imported: number;
  duplicates: number;
  failed: number;
  errors: Array<{ fileName: string; message: string }>;
}

export interface StorageEstimate {
  usage: number;
  quota: number;
  persisted: boolean;
  supported: boolean;
}

export interface LibraryBackup {
  version: 1;
  exportedAt: string;
  tracks: Track[];
  playlists: Playlist[];
  settings: Record<string, unknown>;
}

export interface SmartPlaylist {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
}

export type TrackPatch = Partial<
  Pick<
    Track,
    | "title"
    | "artist"
    | "album"
    | "albumArtist"
    | "genre"
    | "year"
    | "trackNumber"
    | "discNumber"
    | "lyrics"
  >
>;

export type PlaylistPatch = Partial<
  Pick<Playlist, "name" | "description" | "favorite">
>;
