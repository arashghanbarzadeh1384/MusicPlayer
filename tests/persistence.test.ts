import { beforeEach, describe, expect, it } from "vitest";
import { PLAYER_STATE_KEY } from "@/lib/config/constants";
import {
  defaultPlayerState,
  loadPlayerState,
  savePlayerState,
} from "@/lib/player/persistence";

describe("player state persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("returns defaults when nothing is stored", () => {
    expect(loadPlayerState()).toEqual(defaultPlayerState);
  });

  it("round-trips a valid state", () => {
    savePlayerState({
      ...defaultPlayerState,
      currentTrackId: "track-1",
      queue: ["track-1", "track-2"],
      baseQueue: ["track-1", "track-2"],
      queueIndex: 0,
      volume: 0.4,
      shuffle: true,
      repeat: "all",
      currentTime: 42,
      playbackRate: 1.25,
    });
    const loaded = loadPlayerState();
    expect(loaded.currentTrackId).toBe("track-1");
    expect(loaded.queue).toEqual(["track-1", "track-2"]);
    expect(loaded.volume).toBe(0.4);
    expect(loaded.shuffle).toBe(true);
    expect(loaded.repeat).toBe("all");
    expect(loaded.currentTime).toBe(42);
    expect(loaded.playbackRate).toBe(1.25);
  });

  it("clamps invalid values and recovers from corrupt data", () => {
    window.localStorage.setItem(
      PLAYER_STATE_KEY,
      JSON.stringify({
        volume: 5,
        playbackRate: 99,
        repeat: "bogus",
        queue: ["a", 42, "b"],
        queueIndex: 99,
      }),
    );
    const loaded = loadPlayerState();
    expect(loaded.volume).toBe(1);
    expect(loaded.playbackRate).toBe(2);
    expect(loaded.repeat).toBe("all");
    expect(loaded.queue).toEqual(["a", "b"]);
    expect(loaded.queueIndex).toBe(1);

    window.localStorage.setItem(PLAYER_STATE_KEY, "{not json");
    expect(loadPlayerState()).toEqual(defaultPlayerState);
  });
});
