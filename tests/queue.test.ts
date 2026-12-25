import { describe, expect, it } from "vitest";
import {
  buildPlayOrder,
  createQueue,
  getNextIndex,
  getPreviousIndex,
  insertAfterCurrent,
  removeQueueItem,
  shuffleIds,
} from "@/lib/player/queue";

describe("queue helpers", () => {
  it("creates a queue starting at the selected track", () => {
    const snapshot = createQueue(["a", "b", "c"], "b", false);
    expect(snapshot.queue).toEqual(["a", "b", "c"]);
    expect(snapshot.index).toBe(1);
    expect(snapshot.repeat).toBe("off");
  });

  it("keeps the current track first when shuffled", () => {
    const order = buildPlayOrder(["a", "b", "c", "d"], "c", true);
    expect(order[0]).toBe("c");
    expect(order).toHaveLength(4);
    expect(new Set(order)).toEqual(new Set(["a", "b", "c", "d"]));
  });

  it("shuffleIds returns a permutation", () => {
    const ids = ["1", "2", "3", "4", "5"];
    const shuffled = shuffleIds(ids);
    expect(shuffled).toHaveLength(ids.length);
    expect([...shuffled].sort()).toEqual([...ids].sort());
  });

  it("advances and respects repeat modes", () => {
    const snapshot = createQueue(["a", "b"], "b", false);
    expect(getNextIndex(snapshot, true)).toBeNull();
    expect(getNextIndex({ ...snapshot, repeat: "all" }, true)).toBe(0);
    expect(getNextIndex({ ...snapshot, repeat: "one" }, true)).toBe(1);
  });

  it("goes back and wraps with repeat all", () => {
    const snapshot = createQueue(["a", "b"], "a", false);
    expect(getPreviousIndex(snapshot)).toBeNull();
    expect(getPreviousIndex({ ...snapshot, repeat: "all" })).toBe(1);
  });

  it("inserts after current and removes items safely", () => {
    expect(insertAfterCurrent(["a", "b"], 0, ["x", "y"])).toEqual([
      "a",
      "x",
      "y",
      "b",
    ]);
    expect(removeQueueItem(["a", "b", "c"], 1)).toEqual({
      queue: ["a", "c"],
      index: 1,
    });
    expect(removeQueueItem(["a"], 0)).toEqual({ queue: [], index: -1 });
    expect(removeQueueItem(["a"], 5)).toEqual({ queue: ["a"], index: 5 });
  });
});
