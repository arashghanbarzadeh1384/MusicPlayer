import { computeFileHash } from "@/lib/library/duplicates";
import {
  AudioImportError,
  extractMetadata,
  validateAudioFile,
} from "@/lib/library/metadata";
import { trackRepository } from "@/lib/library/repository";
import type {
  ImportProgress,
  ImportSummary,
  TrackRecord,
} from "@/lib/types";
import { createId } from "@/lib/utils";

export async function importAudioFiles(
  files: File[],
  onProgress?: (progress: ImportProgress) => void,
): Promise<ImportSummary> {
  const summary: ImportSummary = {
    imported: 0,
    duplicates: 0,
    failed: 0,
    errors: [],
  };
  const knownHashes = await trackRepository.hashes();

  for (const file of files) {
    const progressId = `${file.name}:${file.size}:${file.lastModified}`;
    onProgress?.({
      id: progressId,
      fileName: file.name,
      status: "reading",
      message: "Reading metadata…",
    });

    try {
      validateAudioFile(file);
      const hash = await computeFileHash(file);
      if (knownHashes.has(hash)) {
        summary.duplicates += 1;
        onProgress?.({
          id: progressId,
          fileName: file.name,
          status: "duplicate",
          message: "Already in your library",
        });
        continue;
      }

      onProgress?.({
        id: progressId,
        fileName: file.name,
        status: "importing",
        message: "Extracting artwork and metadata…",
      });
      const metadata = await extractMetadata(file);
      const now = Date.now();
      const record: TrackRecord = {
        id: createId("track"),
        ...metadata,
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        size: file.size,
        fileHash: hash,
        hasArtwork: Boolean(metadata.artworkBlob),
        favorite: false,
        playCount: 0,
        addedAt: now,
        updatedAt: now,
        audioBlob: file,
      };
      await trackRepository.add(record);
      knownHashes.add(hash);
      summary.imported += 1;
      onProgress?.({
        id: progressId,
        fileName: file.name,
        status: "done",
        message: "Added to library",
      });
    } catch (error) {
      summary.failed += 1;
      const message =
        error instanceof AudioImportError
          ? error.message
          : error instanceof Error
            ? error.message
            : "Import failed.";
      summary.errors.push({ fileName: file.name, message });
      onProgress?.({
        id: progressId,
        fileName: file.name,
        status: "error",
        message,
      });
    }
  }

  return summary;
}
