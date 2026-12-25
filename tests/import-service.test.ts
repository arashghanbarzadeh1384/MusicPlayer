import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { importAudioFiles } from "@/lib/library/import-service";
import { trackRepository } from "@/lib/library/repository";
import type { ImportProgress } from "@/lib/types";

vi.mock("@/lib/library/metadata", () => {
  class AudioImportError extends Error {
    constructor(
      message: string,
      public readonly code: string,
    ) {
      super(message);
      this.name = "AudioImportError";
    }
  }
  return {
    AudioImportError,
    validateAudioFile: vi.fn((file: File) => {
      if (file.size === 0) {
        throw new AudioImportError("The file is empty.", "EMPTY_FILE");
      }
      if (!file.name.toLowerCase().endsWith(".mp3")) {
        throw new AudioImportError(
          "Unsupported format.",
          "UNSUPPORTED_FORMAT",
        );
      }
    }),
    extractMetadata: vi.fn(async (file: File) => ({
      title: file.name.replace(/\.[^.]+$/, ""),
      artist: "Test Artist",
      album: "Test Album",
      duration: 180,
      artworkBlob: undefined,
    })),
  };
});

function audioFile(name: string, content = "audio-bytes"): File {
  return new File([content], name, { type: "audio/mpeg" });
}

describe("importAudioFiles", () => {
  beforeEach(async () => {
    await db.tracks.clear();
    await db.history.clear();
  });

  it("imports valid files and reports progress", async () => {
    const events: ImportProgress[] = [];
    const summary = await importAudioFiles(
      [audioFile("one.mp3", "one"), audioFile("two.mp3", "two")],
      (progress) => events.push(progress),
    );
    expect(summary.imported).toBe(2);
    expect(summary.failed).toBe(0);
    expect(await trackRepository.list()).toHaveLength(2);
    expect(events.some((event) => event.status === "done")).toBe(true);
  });

  it("detects duplicate audio content", async () => {
    await importAudioFiles([audioFile("one.mp3", "same")]);
    const summary = await importAudioFiles([
      audioFile("copy.mp3", "same"),
      audioFile("different.mp3", "different"),
    ]);
    expect(summary.duplicates).toBe(1);
    expect(summary.imported).toBe(1);
    expect(await trackRepository.list()).toHaveLength(2);
  });

  it("reports unsupported and empty files without stopping the batch", async () => {
    const summary = await importAudioFiles([
      audioFile("cover.jpg", "image"),
      audioFile("empty.mp3", ""),
      audioFile("good.mp3", "good"),
    ]);
    expect(summary.imported).toBe(1);
    expect(summary.failed).toBe(2);
    expect(summary.errors).toHaveLength(2);
    expect(summary.errors[0].fileName).toBe("cover.jpg");
  });
});
