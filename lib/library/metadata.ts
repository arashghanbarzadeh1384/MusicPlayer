import { parseBlob, selectCover } from "music-metadata-browser";
import {
  AUDIO_MIME_BY_EXTENSION,
  SUPPORTED_AUDIO_EXTENSIONS,
} from "@/lib/config/constants";
import { getFileExtension, stripFileExtension } from "@/lib/utils";

export interface ExtractedMetadata {
  title: string;
  artist: string;
  album: string;
  albumArtist?: string;
  duration: number;
  genre?: string;
  year?: number;
  trackNumber?: number;
  discNumber?: number;
  lyrics?: string;
  artworkBlob?: Blob;
}

export class AudioImportError extends Error {
  constructor(
    message: string,
    public readonly code:
      | "UNSUPPORTED_FORMAT"
      | "BROWSER_UNSUPPORTED"
      | "METADATA_FAILED"
      | "EMPTY_FILE",
  ) {
    super(message);
    this.name = "AudioImportError";
  }
}

export function isSupportedAudioFile(file: Pick<File, "name">): boolean {
  return (SUPPORTED_AUDIO_EXTENSIONS as readonly string[]).includes(
    getFileExtension(file.name),
  );
}

export function validateAudioFile(file: Pick<File, "name" | "size">): void {
  if (file.size === 0) {
    throw new AudioImportError("The file is empty.", "EMPTY_FILE");
  }
  const extension = getFileExtension(file.name);
  if (!(SUPPORTED_AUDIO_EXTENSIONS as readonly string[]).includes(extension)) {
    throw new AudioImportError(
      `Unsupported format ".${extension || "unknown"}". Use MP3, WAV, FLAC, M4A, AAC, OGG, or OPUS.`,
      "UNSUPPORTED_FORMAT",
    );
  }
  if (typeof document !== "undefined") {
    const audio = document.createElement("audio");
    const mime = AUDIO_MIME_BY_EXTENSION[extension];
    if (mime && audio.canPlayType(mime) === "") {
      throw new AudioImportError(
        `This browser cannot play .${extension} files. Try another browser or convert the file.`,
        "BROWSER_UNSUPPORTED",
      );
    }
  }
}

function getAudioDuration(file: Blob): Promise<number> {
  if (typeof document === "undefined" || typeof URL.createObjectURL !== "function") {
    return Promise.resolve(0);
  }
  return new Promise((resolve) => {
    const audio = document.createElement("audio");
    const url = URL.createObjectURL(file);
    const cleanup = (duration: number) => {
      audio.removeAttribute("src");
      audio.load();
      URL.revokeObjectURL(url);
      resolve(duration);
    };
    const timeout = window.setTimeout(() => cleanup(0), 8000);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      window.clearTimeout(timeout);
      cleanup(Number.isFinite(audio.duration) ? audio.duration : 0);
    };
    audio.onerror = () => {
      window.clearTimeout(timeout);
      cleanup(0);
    };
    audio.src = url;
  });
}

function toArtworkBlob(
  picture: { data: Uint8Array | number[]; format: string } | undefined,
): Blob | undefined {
  if (!picture) return undefined;
  const bytes = new Uint8Array(picture.data);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], {
    type: picture.format || "image/jpeg",
  });
}

export async function extractMetadata(file: File): Promise<ExtractedMetadata> {
  validateAudioFile(file);
  let parsed;
  try {
    parsed = await parseBlob(file, { duration: true, skipCovers: false });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to read audio metadata.";
    throw new AudioImportError(
      `Could not read metadata from "${file.name}". ${message}`,
      "METADATA_FAILED",
    );
  }

  const common = parsed.common;
  const format = parsed.format;
  let duration = format.duration ?? 0;
  if (!Number.isFinite(duration) || duration <= 0) {
    duration = await getAudioDuration(file);
  }

  const cover = selectCover(common.picture) ?? undefined;
  const lyrics = common.lyrics?.filter(Boolean).join("\n\n");

  return {
    title: common.title?.trim() || stripFileExtension(file.name),
    artist: common.artist?.trim() || common.albumartist?.trim() || "Unknown Artist",
    album: common.album?.trim() || "Unknown Album",
    albumArtist: common.albumartist?.trim() || undefined,
    duration,
    genre: common.genre?.[0]?.trim() || undefined,
    year: common.year,
    trackNumber: common.track.no ?? undefined,
    discNumber: common.disk.no ?? undefined,
    lyrics: lyrics || undefined,
    artworkBlob: toArtworkBlob(cover),
  };
}
