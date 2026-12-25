"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { usePlaylistStore } from "@/lib/playlists/playlist-store";
import type { Playlist } from "@/lib/types";
import { useUIStore } from "@/lib/ui/ui-store";
import { playlistSchema } from "@/lib/validation/schemas";
import type { z } from "zod";

type FormValues = z.infer<typeof playlistSchema>;

interface PlaylistFormModalProps {
  open: boolean;
  playlist?: Playlist | null;
  onClose: () => void;
  onSaved: (playlist: Playlist) => void;
}

export function PlaylistFormModal({
  open,
  playlist,
  onClose,
  onSaved,
}: PlaylistFormModalProps) {
  const createPlaylist = usePlaylistStore((state) => state.createPlaylist);
  const updatePlaylist = usePlaylistStore((state) => state.updatePlaylist);
  const toast = useUIStore((state) => state.toast);
  const editing = Boolean(playlist);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(playlistSchema),
    defaultValues: { name: "", description: "" },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      name: playlist?.name ?? "",
      description: playlist?.description ?? "",
    });
  }, [open, playlist, reset]);

  const onSubmit = handleSubmit(async (values) => {
    if (playlist) {
      await updatePlaylist(playlist.id, values);
      const updated = usePlaylistStore
        .getState()
        .playlists.find((item) => item.id === playlist.id);
      toast("Playlist updated", "success");
      onSaved(updated ?? { ...playlist, ...values });
    } else {
      const created = await createPlaylist(values.name, values.description);
      toast("Playlist created", "success");
      onSaved(created);
    }
    onClose();
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? "Edit playlist" : "Create playlist"}
      description={
        editing
          ? "Update the name and description of your playlist."
          : "Give your playlist a name and an optional note."
      }
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="playlist-form" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 size={15} className="spin" /> : null}
            {editing ? "Save changes" : "Create playlist"}
          </Button>
        </>
      }
    >
      <form id="playlist-form" onSubmit={onSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-semibold text-[var(--text-muted)]">
            Playlist name
          </span>
          <input
            autoFocus
            className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 text-sm text-[var(--text)] outline-none placeholder:text-[var(--text-faint)] focus:border-[var(--accent)]"
            placeholder="Late night drive"
            {...register("name")}
          />
          {errors.name ? (
            <span className="mt-1 block text-[10px] text-[var(--danger)]">
              {errors.name.message}
            </span>
          ) : null}
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-semibold text-[var(--text-muted)]">
            Description
          </span>
          <textarea
            rows={3}
            className="w-full resize-none rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-sm leading-6 text-[var(--text)] outline-none placeholder:text-[var(--text-faint)] focus:border-[var(--accent)]"
            placeholder="A slow, cinematic selection…"
            {...register("description")}
          />
          {errors.description ? (
            <span className="mt-1 block text-[10px] text-[var(--danger)]">
              {errors.description.message}
            </span>
          ) : null}
        </label>
      </form>
    </Modal>
  );
}
