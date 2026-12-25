"use client";

import { useMemo, useState } from "react";
import { Check, Search } from "lucide-react";
import { Artwork } from "@/components/ui/artwork";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useLibraryStore } from "@/lib/library/library-store";
import { usePlaylistStore } from "@/lib/playlists/playlist-store";
import type { Playlist } from "@/lib/types";
import { useUIStore } from "@/lib/ui/ui-store";
import { cn, formatTime, normalizeText } from "@/lib/utils";

interface AddTracksModalProps {
  open: boolean;
  playlist: Playlist | null;
  onClose: () => void;
}

export function AddTracksModal({
  open,
  playlist,
  onClose,
}: AddTracksModalProps) {
  const tracks = useLibraryStore((state) => state.tracks);
  const addTracks = usePlaylistStore((state) => state.addTracks);
  const toast = useUIStore((state) => state.toast);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const available = useMemo(() => {
    if (!playlist) return [];
    const existing = new Set(playlist.trackIds);
    const needle = normalizeText(query);
    return tracks
      .filter((track) => !existing.has(track.id))
      .filter(
        (track) =>
          !needle ||
          normalizeText(track.title).includes(needle) ||
          normalizeText(track.artist).includes(needle) ||
          normalizeText(track.album).includes(needle),
      )
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [playlist, query, tracks]);

  const toggle = (id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleClose = () => {
    setSelected(new Set());
    setQuery("");
    onClose();
  };

  const handleAdd = async () => {
    if (!playlist || selected.size === 0) return;
    await addTracks(playlist.id, Array.from(selected));
    toast(
      `Added ${selected.size} ${selected.size === 1 ? "track" : "tracks"} to "${playlist.name}"`,
      "success",
    );
    handleClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Add songs"
      description={
        playlist
          ? `Choose tracks to add to "${playlist.name}".`
          : "Choose tracks from your library."
      }
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={handleClose}>
            Cancel
          </Button>
          <Button onClick={() => void handleAdd()} disabled={selected.size === 0}>
            Add {selected.size > 0 ? selected.size : ""}{" "}
            {selected.size === 1 ? "track" : "tracks"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-faint)]"
            />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search your library…"
              className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] pl-9 pr-3 text-sm text-[var(--text)] outline-none placeholder:text-[var(--text-faint)] focus:border-[var(--accent)]"
            />
          </div>
          {available.length > 0 ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                setSelected(
                  selected.size === available.length
                    ? new Set()
                    : new Set(available.map((track) => track.id)),
                )
              }
            >
              {selected.size === available.length ? "Clear selection" : "Select all"}
            </Button>
          ) : null}
        </div>

        {tracks.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--text-muted)]">
            Your library is empty. Import music first.
          </p>
        ) : available.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--text-muted)]">
            {query
              ? "No tracks match your search."
              : "Every track in your library is already in this playlist."}
          </p>
        ) : (
          <div className="max-h-[46vh] space-y-1 overflow-y-auto rounded-xl border border-[var(--border)] p-1.5">
            {available.map((track) => {
              const isSelected = selected.has(track.id);
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => toggle(track.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors",
                    isSelected
                      ? "bg-[var(--accent-soft)]"
                      : "hover:bg-[var(--surface-2)]",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors",
                      isSelected
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[#090909]"
                        : "border-[var(--border-strong)] text-transparent",
                    )}
                  >
                    <Check size={12} strokeWidth={3} />
                  </span>
                  <Artwork
                    kind="track"
                    id={track.id}
                    hasArtwork={track.hasArtwork}
                    alt=""
                    className="h-10 w-10 rounded-lg"
                    iconSize={16}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-xs font-semibold text-[var(--text)]">
                      {track.title}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--text-muted)]">
                      {track.artist} · {track.album}
                    </p>
                  </div>
                  <span className="text-[11px] tabular-nums text-[var(--text-faint)]">
                    {formatTime(track.duration)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}
