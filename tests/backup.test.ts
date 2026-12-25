import { describe, expect, it } from "vitest";
import { parseBackup, serializeBackup } from "@/lib/library/backup";
import type { LibraryBackup, Track } from "@/lib/types";

const track: Track = {
  id: "t1",
  title: "Song",
  artist: "Artist",
  album: "Album",
  duration: 100,
  fileName: "song.mp3",
  mimeType: "audio/mpeg",
  size: 10,
  fileHash: "hash",
  hasArtwork: false,
  favorite: true,
  playCount: 3,
  addedAt: 1,
  updatedAt: 1,
};

describe("library backup", () => {
  it("serializes and parses a valid backup", () => {
    const backup: LibraryBackup = {
      version: 1,
      exportedAt: "2026-01-01T00:00:00.000Z",
      tracks: [track],
      playlists: [],
      settings: { theme: "dark" },
    };
    const parsed = parseBackup(serializeBackup(backup));
    expect(parsed.version).toBe(1);
    expect(parsed.tracks).toHaveLength(1);
    expect(parsed.tracks[0].title).toBe("Song");
    expect(parsed.tracks[0].duration).toBe(100);
    expect(parsed.settings).toEqual({ theme: "dark" });
  });

  it("rejects invalid JSON and invalid backups", () => {
    expect(() => parseBackup("not json")).toThrow(/valid JSON/);
    expect(() => parseBackup(JSON.stringify({ version: 2 }))).toThrow(
      /valid NOIR library backup/,
    );
  });
});
