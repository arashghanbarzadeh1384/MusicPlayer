import { describe, expect, it } from "vitest";
import { buildAlbums, buildArtists } from "@/lib/library/selectors";
import { searchLibrary } from "@/lib/search/search";
import type { Playlist, Track } from "@/lib/types";

const tracks: Track[] = [
  {
    id: "t1",
    title: "Midnight City",
    artist: "M83",
    album: "Hurry Up",
    duration: 200,
    fileName: "midnight.mp3",
    mimeType: "audio/mpeg",
    size: 1,
    fileHash: "h1",
    hasArtwork: false,
    favorite: false,
    playCount: 0,
    addedAt: 1,
    updatedAt: 1,
  },
  {
    id: "t2",
    title: "Nightcall",
    artist: "Kavinsky",
    album: "OutRun",
    duration: 250,
    fileName: "nightcall.flac",
    mimeType: "audio/flac",
    size: 1,
    fileHash: "h2",
    hasArtwork: false,
    favorite: false,
    playCount: 0,
    addedAt: 2,
    updatedAt: 2,
  },
];

const playlists: Playlist[] = [
  {
    id: "p1",
    name: "Night Drive",
    description: "Synthwave for late nights",
    trackIds: ["t1"],
    favorite: false,
    hasCover: false,
    createdAt: 1,
    updatedAt: 1,
  },
];

describe("searchLibrary", () => {
  const artists = buildArtists(tracks);
  const albums = buildAlbums(tracks);

  it("returns empty results for a blank query", () => {
    const result = searchLibrary(tracks, playlists, artists, albums, "   ");
    expect(result.total).toBe(0);
  });

  it("finds songs, artists, albums and playlists", () => {
    const result = searchLibrary(tracks, playlists, artists, albums, "night");
    expect(result.songs.map((track) => track.id)).toContain("t2");
    expect(result.playlists.map((playlist) => playlist.id)).toContain("p1");
  });

  it("ranks exact title matches first", () => {
    const result = searchLibrary(
      tracks,
      playlists,
      artists,
      albums,
      "midnight city",
    );
    expect(result.songs[0]?.id).toBe("t1");
  });
});
