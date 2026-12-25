"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Download,
  Heart,
  ImagePlus,
  ListMusic,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { AddTracksModal } from "@/components/playlists/add-tracks-modal";
import { PlaylistExportModal } from "@/components/playlists/playlist-export-modal";
import { PlaylistFormModal } from "@/components/playlists/playlist-form-modal";
import { Artwork } from "@/components/ui/artwork";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { PageHeader } from "@/components/ui/page-header";
import { PlaylistCard } from "@/components/ui/playlist-card";
import { PageSkeleton } from "@/components/ui/skeleton";
import { TrackList } from "@/components/ui/track-list";
import { useLibraryStore } from "@/lib/library/library-store";
import {
  getPlaylistDuration,
  getTracksByIds,
} from "@/lib/library/selectors";
import { buildSmartPlaylists } from "@/lib/playlists/service";
import { usePlaylistStore } from "@/lib/playlists/playlist-store";
import { usePlayerStore } from "@/lib/player/player-store";
import type { Playlist } from "@/lib/types";
import { useUIStore } from "@/lib/ui/ui-store";
import { formatDate, formatLongDuration } from "@/lib/utils";

export function PlaylistsView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const selectedId = searchParams.get("id");
  const smartId = searchParams.get("smart");
  const tracks = useLibraryStore((state) => state.tracks);
  const hydrated = useLibraryStore((state) => state.hydrated);
  const playlists = usePlaylistStore((state) => state.playlists);
  const deletePlaylist = usePlaylistStore((state) => state.deletePlaylist);
  const toggleFavorite = usePlaylistStore((state) => state.toggleFavorite);
  const removeTrack = usePlaylistStore((state) => state.removeTrack);
  const reorderTrack = usePlaylistStore((state) => state.reorderTrack);
  const setCover = usePlaylistStore((state) => state.setCover);
  const touch = usePlaylistStore((state) => state.touch);
  const importPlaylist = usePlaylistStore((state) => state.importPlaylist);
  const playContext = usePlayerStore((state) => state.playContext);
  const toast = useUIStore((state) => state.toast);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Playlist | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const smartPlaylists = useMemo(() => buildSmartPlaylists(tracks), [tracks]);
  const selectedSmart = smartId
    ? smartPlaylists.find((item) => item.id === smartId)
    : undefined;
  const selectedPlaylist = selectedId
    ? playlists.find((item) => item.id === selectedId)
    : undefined;

  if (!hydrated) return <PageSkeleton />;

  if (selectedSmart) {
    const smartTracks = getTracksByIds(tracks, selectedSmart.trackIds);
    return (
      <div className="fade-up">
        <Link
          href="/playlists"
          className="mb-7 inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
        >
          <ArrowLeft size={14} />
          All playlists
        </Link>
        <header className="mb-8 flex flex-col gap-6 sm:flex-row sm:items-end">
          <div className="grid h-40 w-40 shrink-0 place-items-center rounded-2xl border border-[var(--border)] bg-[var(--accent-soft)] text-[var(--accent)] sm:h-48 sm:w-48">
            <Sparkles size={42} strokeWidth={1.3} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="eyebrow mb-2">Smart playlist</p>
            <h1 className="font-display text-4xl leading-[0.95] text-[var(--text)] sm:text-6xl">
              {selectedSmart.name}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--text-muted)]">
              {selectedSmart.description}
            </p>
            <p className="mt-2 text-xs text-[var(--text-faint)]">
              {smartTracks.length}{" "}
              {smartTracks.length === 1 ? "track" : "tracks"} · updates
              automatically
            </p>
            <div className="mt-5">
              <Button
                onClick={() => void playContext(selectedSmart.trackIds, 0)}
                disabled={smartTracks.length === 0}
              >
                <Play size={15} fill="currentColor" />
                Play all
              </Button>
            </div>
          </div>
        </header>
        {smartTracks.length === 0 ? (
          <EmptyState
            compact
            icon={Sparkles}
            title="Nothing here yet"
            description="This smart playlist will fill automatically as your library and listening history grow."
          />
        ) : (
          <div className="surface rounded-2xl p-1.5">
            <TrackList
              tracks={smartTracks}
              contextIds={selectedSmart.trackIds}
              showIndex
              showAlbum
              virtualize={false}
            />
          </div>
        )}
      </div>
    );
  }

  if (selectedId) {
    if (!selectedPlaylist) {
      return (
        <div className="fade-up">
          <EmptyState
            icon={ListMusic}
            title="Playlist not found"
            description="This playlist may have been deleted."
            action={
              <Link href="/playlists">
                <Button variant="secondary">Back to playlists</Button>
              </Link>
            }
          />
        </div>
      );
    }

    const playlistTracks = getTracksByIds(tracks, selectedPlaylist.trackIds);
    const ids = playlistTracks.map((track) => track.id);
    const duration = getPlaylistDuration(tracks, selectedPlaylist);

    return (
      <div className="fade-up">
        <Link
          href="/playlists"
          className="mb-7 inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
        >
          <ArrowLeft size={14} />
          All playlists
        </Link>

        <header className="mb-9 flex flex-col gap-6 sm:flex-row sm:items-end">
          <div className="relative w-48 shrink-0 sm:w-56">
            <Artwork
              kind="playlist"
              id={selectedPlaylist.id}
              hasArtwork={selectedPlaylist.hasCover}
              alt={`${selectedPlaylist.name} cover`}
              className="aspect-square w-full rounded-2xl shadow-[var(--shadow-soft)]"
              iconSize={46}
            />
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              className="absolute bottom-3 right-3 z-10 inline-flex h-9 items-center gap-1.5 rounded-full bg-black/65 px-3 text-[10px] font-semibold text-white backdrop-blur-md transition-colors hover:bg-black/80"
            >
              <ImagePlus size={13} />
              Cover
            </button>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="hidden"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (file) {
                  await setCover(selectedPlaylist.id, file);
                  toast("Playlist cover updated", "success");
                }
                event.target.value = "";
              }}
            />
          </div>

          <div className="min-w-0 flex-1">
            <p className="eyebrow mb-2">Playlist</p>
            <h1 className="font-display text-4xl leading-[0.95] text-[var(--text)] sm:text-6xl">
              {selectedPlaylist.name}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--text-muted)]">
              {selectedPlaylist.description || "A personal playlist."}
            </p>
            <p className="mt-2 text-xs text-[var(--text-faint)]">
              {playlistTracks.length}{" "}
              {playlistTracks.length === 1 ? "track" : "tracks"} ·{" "}
              {formatLongDuration(duration)} · Created{" "}
              {formatDate(selectedPlaylist.createdAt)}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Button
                onClick={() => {
                  void touch(selectedPlaylist.id);
                  void playContext(ids, 0);
                }}
                disabled={ids.length === 0}
              >
                <Play size={15} fill="currentColor" />
                Play all
              </Button>
              <Button variant="secondary" onClick={() => setAddOpen(true)}>
                <Plus size={15} />
                Add songs
              </Button>
              <IconButton
                label={
                  selectedPlaylist.favorite
                    ? "Remove playlist from favorites"
                    : "Favorite playlist"
                }
                active={selectedPlaylist.favorite}
                onClick={() => void toggleFavorite(selectedPlaylist.id)}
              >
                <Heart
                  size={17}
                  fill={selectedPlaylist.favorite ? "currentColor" : "none"}
                />
              </IconButton>
              <IconButton
                label="Edit playlist"
                onClick={() => {
                  setEditing(selectedPlaylist);
                  setFormOpen(true);
                }}
              >
                <Pencil size={16} />
              </IconButton>
              <IconButton
                label="Export playlist"
                onClick={() => setExportOpen(true)}
              >
                <Download size={16} />
              </IconButton>
              <IconButton
                label="Delete playlist"
                onClick={() => setDeleteOpen(true)}
                className="hover:!bg-[rgba(227,107,107,0.12)] hover:!text-[var(--danger)]"
              >
                <Trash2 size={16} />
              </IconButton>
            </div>
            {selectedPlaylist.hasCover ? (
              <button
                type="button"
                onClick={async () => {
                  await setCover(selectedPlaylist.id, undefined);
                  toast("Playlist cover removed");
                }}
                className="mt-3 text-[11px] text-[var(--text-faint)] hover:text-[var(--text)] hover:underline"
              >
                Remove custom cover
              </button>
            ) : null}
          </div>
        </header>

        {playlistTracks.length === 0 ? (
          <EmptyState
            compact
            icon={ListMusic}
            title="This playlist is empty"
            description="Add songs from your library, then drag tracks to shape the order."
            action={
              <Button onClick={() => setAddOpen(true)}>
                <Plus size={15} />
                Add songs
              </Button>
            }
          />
        ) : (
          <div className="surface rounded-2xl p-1.5">
            <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-faint)]">
              Drag to reorder
            </p>
            <TrackList
              tracks={playlistTracks}
              contextIds={ids}
              showIndex
              showAlbum
              virtualize={false}
              reorderable
              onReorder={(from, to) =>
                void reorderTrack(selectedPlaylist.id, from, to)
              }
              onRemoveFromPlaylist={(trackId) => {
                void removeTrack(selectedPlaylist.id, trackId);
                toast("Removed from playlist");
              }}
            />
          </div>
        )}

        <PlaylistFormModal
          open={formOpen}
          playlist={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={() => {
            setEditing(null);
          }}
        />
        <AddTracksModal
          open={addOpen}
          playlist={selectedPlaylist}
          onClose={() => setAddOpen(false)}
        />
        <PlaylistExportModal
          open={exportOpen}
          playlist={selectedPlaylist}
          onClose={() => setExportOpen(false)}
        />
        <ConfirmDialog
          open={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          title={`Delete "${selectedPlaylist.name}"?`}
          description="The playlist will be removed. Your audio files remain in your library."
          confirmLabel="Delete playlist"
          onConfirm={async () => {
            await deletePlaylist(selectedPlaylist.id);
            toast("Playlist deleted");
            router.push("/playlists");
          }}
        />
      </div>
    );
  }

  const handleImport = async (file: File) => {
    try {
      const result = await importPlaylist(file, tracks);
      toast(
        `Imported "${result.playlist.name}" · ${result.matched} ${
          result.matched === 1 ? "track" : "tracks"
        } matched`,
        "success",
      );
      router.push(`/playlists?id=${encodeURIComponent(result.playlist.id)}`);
    } catch (error) {
      toast(
        error instanceof Error ? error.message : "Playlist import failed.",
        "error",
      );
    }
  };

  return (
    <div className="fade-up space-y-11">
      <PageHeader
        eyebrow="Collection"
        title="Playlists"
        description="Curated listening, smart collections, and portable playlist files."
        actions={
          <>
            <input
              ref={importInputRef}
              type="file"
              accept=".json,.m3u,.m3u8"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void handleImport(file);
                event.target.value = "";
              }}
            />
            <Button
              variant="secondary"
              onClick={() => importInputRef.current?.click()}
            >
              <Upload size={15} />
              Import playlist
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus size={15} />
              Create playlist
            </Button>
          </>
        }
      />

      <section>
        <div className="mb-5">
          <p className="eyebrow mb-1.5">Always current</p>
          <h2 className="font-display text-[1.75rem] leading-none text-[var(--text)]">
            Smart playlists
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {smartPlaylists.map((smart) => (
            <div key={smart.id} className="surface flex flex-col rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Sparkles size={17} />
                </div>
                <button
                  type="button"
                  aria-label={`Play ${smart.name}`}
                  disabled={smart.trackIds.length === 0}
                  onClick={() => void playContext(smart.trackIds, 0)}
                  className="grid h-9 w-9 place-items-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)] disabled:opacity-30"
                >
                  <Play size={15} fill="currentColor" />
                </button>
              </div>
              <p className="mt-3 text-sm font-semibold text-[var(--text)]">
                {smart.name}
              </p>
              <p className="mt-1 flex-1 text-[11px] leading-5 text-[var(--text-muted)]">
                {smart.description}
              </p>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-faint)]">
                  {smart.trackIds.length}{" "}
                  {smart.trackIds.length === 1 ? "track" : "tracks"}
                </span>
                <Link
                  href={`/playlists?smart=${encodeURIComponent(smart.id)}`}
                  className="text-[11px] font-semibold text-[var(--accent)] hover:underline"
                >
                  Open
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-5">
          <p className="eyebrow mb-1.5">Curated by you</p>
          <h2 className="font-display text-[1.75rem] leading-none text-[var(--text)]">
            Your playlists
          </h2>
        </div>
        {playlists.length === 0 ? (
          <EmptyState
            compact
            icon={ListMusic}
            title="No playlists yet"
            description="Create a playlist for a mood, a moment, or a long night. You can also import M3U/M3U8 or NOIR playlist files."
            action={
              <Button
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <Plus size={15} />
                Create playlist
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {[...playlists]
              .sort(
                (a, b) =>
                  Number(b.favorite) - Number(a.favorite) ||
                  (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0) ||
                  b.updatedAt - a.updatedAt,
              )
              .map((playlist) => (
                <PlaylistCard
                  key={playlist.id}
                  playlist={playlist}
                  trackCount={playlist.trackIds.length}
                  duration={getPlaylistDuration(tracks, playlist)}
                />
              ))}
          </div>
        )}
      </section>

      <PlaylistFormModal
        open={formOpen}
        playlist={editing}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSaved={(playlist) => {
          if (!editing) {
            router.push(`/playlists?id=${encodeURIComponent(playlist.id)}`);
          }
          setEditing(null);
        }}
      />
    </div>
  );
}
