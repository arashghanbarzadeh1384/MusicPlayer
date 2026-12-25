import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import {
  playlistRepository,
  settingsRepository,
  trackRepository,
} from "@/lib/library/repository";
import type { TrackRecord } from "@/lib/types";

function makeRecord(id: string, overrides: Partial<TrackRecord> = {}): TrackRecord {
  return {
    id,
    title: `Track ${id}`,
    artist: "Artist",
    album: "Album",
    duration: 120,
    fileName: `${id}.mp3`,
    mimeType: "audio/mpeg",
    size: 1000,
    fileHash: `hash-${id}`,
    hasArtwork: false,
    favorite: false,
    playCount: 0,
    addedAt: Date.now(),
    updatedAt: Date.now(),
    audioBlob: new Blob(["audio"], { type: "audio/mpeg" }),
    ...overrides,
  };
}

describe("trackRepository", () => {
  beforeEach(async () => {
    await db.tracks.clear();
    await db.playlists.clear();
    await db.history.clear();
    await db.settings.clear();
  });

  it("adds, lists, gets and updates tracks", async () => {
    await trackRepository.add(makeRecord("a"));
    await trackRepository.add(makeRecord("b"));
    const list = await trackRepository.list();
    expect(list).toHaveLength(2);
    expect(list[0]).not.toHaveProperty("audioBlob");

    const updated = await trackRepository.update("a", { title: "Renamed" });
    expect(updated?.title).toBe("Renamed");
    expect((await trackRepository.get("a"))?.title).toBe("Renamed");
  });

  it("stores and replaces artwork", async () => {
    await trackRepository.add(makeRecord("a"));
    await trackRepository.setArtwork(
      "a",
      new Blob(["img"], { type: "image/png" }),
    );
    expect((await trackRepository.get("a"))?.hasArtwork).toBe(true);
    expect(await trackRepository.getArtworkBlob("a")).toBeDefined();
    await trackRepository.setArtwork("a", undefined);
    expect((await trackRepository.get("a"))?.hasArtwork).toBe(false);
    expect(await trackRepository.getArtworkBlob("a")).toBeUndefined();
  });

  it("records play counts and history", async () => {
    await trackRepository.add(makeRecord("a"));
    await trackRepository.recordPlay("a");
    await trackRepository.recordPlay("a");
    const track = await trackRepository.get("a");
    expect(track?.playCount).toBe(2);
    expect(track?.lastPlayedAt).toBeTypeOf("number");
    expect(await db.history.where("trackId").equals("a").count()).toBe(2);
  });

  it("removes a track from playlists and history", async () => {
    await trackRepository.add(makeRecord("a"));
    await trackRepository.add(makeRecord("b"));
    const playlist = await playlistRepository.create({
      name: "Mix",
      description: "",
      trackIds: ["a", "b"],
    });
    await trackRepository.recordPlay("a");
    await trackRepository.remove("a");
    expect(await trackRepository.get("a")).toBeUndefined();
    expect(await db.history.where("trackId").equals("a").count()).toBe(0);
    expect((await playlistRepository.get(playlist.id))?.trackIds).toEqual(["b"]);
  });

  it("reports hashes and clears the library", async () => {
    await trackRepository.add(makeRecord("a"));
    expect(await trackRepository.hashes()).toEqual(new Set(["hash-a"]));
    await trackRepository.clear();
    expect(await trackRepository.list()).toHaveLength(0);
  });
});

describe("playlistRepository and settingsRepository", () => {
  beforeEach(async () => {
    await db.playlists.clear();
    await db.settings.clear();
  });

  it("creates, updates, reorders and deletes playlists", async () => {
    const playlist = await playlistRepository.create({
      name: "Road Trip",
      description: "Long drive",
    });
    expect(playlist.trackIds).toEqual([]);

    await playlistRepository.setTrackIds(playlist.id, ["a", "b", "c"]);
    await playlistRepository.setTrackIds(playlist.id, ["c", "a", "b"]);
    expect((await playlistRepository.get(playlist.id))?.trackIds).toEqual([
      "c",
      "a",
      "b",
    ]);

    await playlistRepository.setCover(
      playlist.id,
      new Blob(["cover"], { type: "image/jpeg" }),
    );
    expect((await playlistRepository.get(playlist.id))?.hasCover).toBe(true);
    expect(await playlistRepository.getCoverBlob(playlist.id)).toBeDefined();

    await playlistRepository.remove(playlist.id);
    expect(await playlistRepository.get(playlist.id)).toBeUndefined();
  });

  it("stores and reads settings", async () => {
    await settingsRepository.set("theme", "dark");
    expect(await settingsRepository.get<string>("theme")).toBe("dark");
    expect(await settingsRepository.get<string>("missing")).toBeUndefined();
  });
});
