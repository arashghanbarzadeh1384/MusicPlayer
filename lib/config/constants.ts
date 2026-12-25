export const SUPPORTED_AUDIO_EXTENSIONS = [
  "mp3",
  "wav",
  "flac",
  "m4a",
  "aac",
  "ogg",
  "opus",
] as const;

export const AUDIO_MIME_BY_EXTENSION: Record<string, string> = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  flac: "audio/flac",
  m4a: "audio/mp4",
  aac: "audio/aac",
  ogg: "audio/ogg",
  opus: "audio/ogg; codecs=opus",
};

export const EQ_FREQUENCIES = [60, 230, 910, 3600, 14000] as const;

export const EQ_PRESETS: Record<string, number[]> = {
  Flat: [0, 0, 0, 0, 0],
  Warm: [2.5, 1.5, 0, -1, -2],
  Bass: [5, 3, 0, 0, 0],
  Vocal: [-1, 0, 3, 2, 0],
  Bright: [0, 1, 2, 3, 4],
  Club: [3, 2, 0, 1, 3],
};

export const DB_NAME = "noir-music-library";
export const SETTINGS_KEY = "noir-preferences";
export const PLAYER_STATE_KEY = "noir-player-state";
export const RECENT_SEARCHES_KEY = "noir-recent-searches";

export const TRACK_ROW_HEIGHT = 64;
