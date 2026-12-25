"use client";

import { Braces, FileAudio, Download } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useLibraryStore } from "@/lib/library/library-store";
import { usePlaylistStore } from "@/lib/playlists/playlist-store";
import type { Playlist } from "@/lib/types";
import { useUIStore } from "@/lib/ui/ui-store";
import { downloadBlob } from "@/lib/utils";

interface PlaylistExportModalProps {
  open: boolean;
  playlist: Playlist | null;
  onClose: () => void;
}

export function PlaylistExportModal({
  open,
  playlist,
  onClose,
}: PlaylistExportModalProps) {
  const tracks = useLibraryStore((state) => state.tracks);
  const exportPlaylist = usePlaylistStore((state) => state.exportPlaylist);
  const toast = useUIStore((state) => state.toast);

  const handleExport = (format: "json" | "m3u") => {
    if (!playlist) return;
    const result = exportPlaylist(playlist.id, tracks, format);
    if (!result) return;
    downloadBlob(result.blob, result.fileName);
    toast(`Exported "${playlist.name}"`, "success");
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Export playlist"
      description="Choose a format. Exports contain track references and metadata, not audio files."
      size="sm"
    >
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => handleExport("json")}
          className="surface surface-hover flex w-full items-center gap-4 rounded-xl p-4 text-left"
        >
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <Braces size={19} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[var(--text)]">
              NOIR playlist JSON
            </p>
            <p className="mt-1 text-[11px] leading-5 text-[var(--text-muted)]">
              Preserves name, description, favorite state, and track metadata.
            </p>
          </div>
          <Download size={15} className="text-[var(--text-faint)]" />
        </button>
        <button
          type="button"
          onClick={() => handleExport("m3u")}
          className="surface surface-hover flex w-full items-center gap-4 rounded-xl p-4 text-left"
        >
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-[var(--surface-2)] text-[var(--text-muted)]">
            <FileAudio size={19} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[var(--text)]">
              M3U8 playlist
            </p>
            <p className="mt-1 text-[11px] leading-5 text-[var(--text-muted)]">
              UTF-8 extended M3U with file names and NOIR track identifiers.
            </p>
          </div>
          <Download size={15} className="text-[var(--text-faint)]" />
        </button>
      </div>
    </Modal>
  );
}
