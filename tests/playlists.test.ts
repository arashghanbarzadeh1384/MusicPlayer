import { describe, expect, it } from "vitest";
import {
  buildSmartPlaylists,
  parsePlaylistText,
  serializePlaylistJson,
  serializePlaylistM3u,
} from "@/lib/playlists/service";
import type { Playlist, Track } from "@/lib/types";

function makeTrack(overrides: Partial<Track> = {}): Track {
  return {
    id: "track-1",
    title: "Midnight City",
    artist: "M83",
    album: "Hurry Up, We're Dreaming",
    duration: 243,
    fileName: "01 Midnight City.mp3",
    mimeType: "audio/mpeg",
    size: 1000,
    fileHash: "hash-1",
    hasArtwork: false,
    favorite: false,
    playCount: 0,
    addedAt: 100,
    updatedAt: 100,
    ...overrides,
  };
}

describe("playlist services", () => {
  const tracks = [
    makeTrack(),
    makeTrack({
      id: "track-2",
      title: "Nightcall",
      artist: "Kavinsky",
      album: "OutRun",
      fileName: "02 Nightcall.flac",
      favorite: true,
      playCount: 5,
      lastPlayedAt: 500,
      addedAt: 200,
    }),
    makeTrack({
      id: "track-3",
      title: "Intro",
      artist: "The xx",
      album: "xx",
      fileName: "03 Intro.mp3",
      playCount: 2,
      lastPlayedAt: 300,
      addedAt: 300,
    }),
  ];

  it("parses M3U playlists using metadata and file names", () => {
    const text = [
      "#EXTM3U",
      "#EXTINF:243,M83 - Midnight City",
      "01 Midnight City.mp3",
      "#EXTINF:250,Kavinsky - Nightcall",
      "02 Nightcall.flac",
    ].join("\n");
    const parsed = parsePlaylistText(text, "Drive.m3u", tracks);
    expect(parsed.name).toBe("Drive");
    expect(parsed.trackIds).toEqual(["track-1", "track-2"]);
  });

  it("parses exported M3U with NOIR track ids", () => {
    const playlist: Playlist = {
      id: "p1",
      name: "Drive",
      description: "",
      trackIds: ["track-2", "track-3"],
      favorite: false,
      hasCover: false,
      createdAt: 1,
      updatedAt: 1,
    };
    const m3u = serializePlaylistM3u(playlist, tracks);
    const parsed = parsePlaylistText(m3u, "Drive.m3u8", tracks);
    expect(parsed.trackIds).toEqual(["track-2", "track-3"]);
  });

  it("round-trips JSON playlists and rejects invalid files", () => {
    const playlist: Playlist = {
      id: "p1",
      name: "Favorites",
      description: "Best of",
      trackIds: ["track-1", "track-3"],
      favorite: true,
      hasCover: false,
      createdAt: 1,
      updatedAt: 1,
    };
    const json = serializePlaylistJson(playlist, tracks);
    const parsed = parsePlaylistText(json, "favorites.json", tracks);
    expect(parsed.name).toBe("Favorites");
    expect(parsed.trackIds).toEqual(["track-1", "track-3"]);
    expect(parsed.favorite).toBe(true);
    expect(() => parsePlaylistText("{bad", "x.json", tracks)).toThrow();
    expect(() => parsePlaylistText("{}", "x.json", tracks)).toThrow();
  });

  it("builds smart playlists from real listening data", () => {
    const smart = buildSmartPlaylists(tracks);
    const byId = new Map(smart.map((item) => [item.id, item]));
    expect(byId.get("smart:recently-added")?.trackIds[0]).toBe("track-3");
    expect(byId.get("smart:most-played")?.trackIds[0]).toBe("track-2");
    expect(byId.get("smart:favorites")?.trackIds).toEqual(["track-2"]);
    expect(byId.get("smart:recently-played")?.trackIds[0]).toBe("track-2");
    expect(byId.get("smart:never-played")?.trackIds).toEqual(["track-1"]);
  });
});
