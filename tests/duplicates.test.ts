import { describe, expect, it } from "vitest";
import { computeFileHash, findDuplicateTrackId } from "@/lib/library/duplicates";

describe("duplicate detection", () => {
  it("computes a stable hash for identical content", async () => {
    const first = await computeFileHash(new Blob(["same audio bytes"]));
    const second = await computeFileHash(new Blob(["same audio bytes"]));
    const different = await computeFileHash(new Blob(["other audio bytes"]));
    expect(first).toBe(second);
    expect(first).not.toBe(different);
    expect(first.length).toBeGreaterThan(0);
  });

  it("checks membership in existing hashes", () => {
    const hashes = new Set(["abc", "def"]);
    expect(findDuplicateTrackId("abc", hashes)).toBe(true);
    expect(findDuplicateTrackId("zzz", hashes)).toBe(false);
  });
});
