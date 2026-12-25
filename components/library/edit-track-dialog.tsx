"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { Artwork } from "@/components/ui/artwork";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useArtworkUrl } from "@/hooks/use-artwork";
import { useLibraryStore } from "@/lib/library/library-store";
import { useUIStore } from "@/lib/ui/ui-store";
import {
  trackEditFormSchema,
  type TrackEditFormValues,
} from "@/lib/validation/schemas";

const inputClass =
  "h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 text-sm text-[var(--text)] outline-none transition-colors placeholder:text-[var(--text-faint)] focus:border-[var(--accent)]";

export function EditTrackDialog() {
  const editTrackId = useUIStore((state) => state.editTrackId);
  const closeEditTrack = useUIStore((state) => state.closeEditTrack);
  const toast = useUIStore((state) => state.toast);
  const track = useLibraryStore((state) =>
    editTrackId
      ? state.tracks.find((item) => item.id === editTrackId) ?? null
      : null,
  );
  const updateTrack = useLibraryStore((state) => state.updateTrack);
  const setArtwork = useLibraryStore((state) => state.setArtwork);
  const [artworkFile, setArtworkFile] = useState<File | null>(null);
  const [removeArtwork, setRemoveArtwork] = useState(false);
  const existingArtworkUrl = useArtworkUrl("track", track?.id, Boolean(track?.hasArtwork));
  const previewUrl = useMemo(
    () => (artworkFile ? URL.createObjectURL(artworkFile) : null),
    [artworkFile],
  );

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TrackEditFormValues>({
    resolver: zodResolver(trackEditFormSchema),
    defaultValues: {
      title: "",
      artist: "",
      album: "",
      albumArtist: "",
      genre: "",
      year: "",
      trackNumber: "",
      discNumber: "",
      lyrics: "",
    },
  });

  useEffect(() => {
    if (!track) return;
    reset({
      title: track.title,
      artist: track.artist,
      album: track.album,
      albumArtist: track.albumArtist ?? "",
      genre: track.genre ?? "",
      year: track.year ? String(track.year) : "",
      trackNumber: track.trackNumber ? String(track.trackNumber) : "",
      discNumber: track.discNumber ? String(track.discNumber) : "",
      lyrics: track.lyrics ?? "",
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setArtworkFile(null);
    setRemoveArtwork(false);
  }, [reset, track]);

  const onSubmit = handleSubmit(async (values) => {
    if (!track) return;
    await updateTrack(track.id, {
      title: values.title,
      artist: values.artist,
      album: values.album,
      albumArtist: values.albumArtist || undefined,
      genre: values.genre || undefined,
      year: values.year ? Number(values.year) : undefined,
      trackNumber: values.trackNumber ? Number(values.trackNumber) : undefined,
      discNumber: values.discNumber ? Number(values.discNumber) : undefined,
      lyrics: values.lyrics || undefined,
    });
    if (artworkFile) await setArtwork(track.id, artworkFile);
    else if (removeArtwork) await setArtwork(track.id, undefined);
    toast("Track details updated", "success");
    closeEditTrack();
  });

  const visibleArtwork = previewUrl ?? (removeArtwork ? null : existingArtworkUrl);

  return (
    <Modal
      open={Boolean(editTrackId && track)}
      onClose={closeEditTrack}
      title="Edit track"
      description="Changes are saved to your local library."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={closeEditTrack}>
            Cancel
          </Button>
          <Button type="submit" form="edit-track-form" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 size={15} className="spin" /> : null}
            Save changes
          </Button>
        </>
      }
    >
      {track ? (
        <form id="edit-track-form" onSubmit={onSubmit} className="space-y-5">
          <div className="flex flex-col gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/40 p-4 sm:flex-row sm:items-center">
            {visibleArtwork ? (
              <img
                src={visibleArtwork}
                alt="Track artwork preview"
                className="h-24 w-24 shrink-0 rounded-xl object-cover"
              />
            ) : (
              <Artwork
                kind="track"
                id={track.id}
                hasArtwork={false}
                alt="No artwork"
                className="h-24 w-24 rounded-xl"
                iconSize={30}
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[var(--text)]">
                Album artwork
              </p>
              <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">
                Replace the embedded cover with a JPG, PNG, or WebP image.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--text)] transition-colors hover:bg-[var(--surface-3)]">
                  <ImagePlus size={14} />
                  Replace artwork
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) {
                        setArtworkFile(file);
                        setRemoveArtwork(false);
                      }
                      event.target.value = "";
                    }}
                  />
                </label>
                {track.hasArtwork || artworkFile ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setArtworkFile(null);
                      setRemoveArtwork(true);
                    }}
                  >
                    <Trash2 size={13} />
                    Remove
                  </Button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" error={errors.title?.message}>
              <input className={inputClass} {...register("title")} />
            </Field>
            <Field label="Artist" error={errors.artist?.message}>
              <input className={inputClass} {...register("artist")} />
            </Field>
            <Field label="Album" error={errors.album?.message}>
              <input className={inputClass} {...register("album")} />
            </Field>
            <Field label="Album artist" error={errors.albumArtist?.message}>
              <input className={inputClass} {...register("albumArtist")} />
            </Field>
            <Field label="Genre" error={errors.genre?.message}>
              <input className={inputClass} {...register("genre")} />
            </Field>
            <Field label="Release year" error={errors.year?.message}>
              <input
                className={inputClass}
                inputMode="numeric"
                placeholder="2024"
                {...register("year")}
              />
            </Field>
            <Field label="Track number" error={errors.trackNumber?.message}>
              <input
                className={inputClass}
                inputMode="numeric"
                placeholder="1"
                {...register("trackNumber")}
              />
            </Field>
            <Field label="Disc number" error={errors.discNumber?.message}>
              <input
                className={inputClass}
                inputMode="numeric"
                placeholder="1"
                {...register("discNumber")}
              />
            </Field>
          </div>

          <Field label="Lyrics" error={errors.lyrics?.message}>
            <textarea
              rows={6}
              className="w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-sm leading-6 text-[var(--text)] outline-none transition-colors placeholder:text-[var(--text-faint)] focus:border-[var(--accent)]"
              placeholder="Paste lyrics here to show them in Now Playing…"
              {...register("lyrics")}
            />
          </Field>

          <p className="text-[11px] text-[var(--text-faint)]">
            File: {track.fileName} · {track.mimeType || "audio"} ·{" "}
            {track.fileHash.slice(0, 12)}…
          </p>
        </form>
      ) : null}
    </Modal>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-semibold text-[var(--text-muted)]">
        {label}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-[10px] text-[var(--danger)]">{error}</span>
      ) : null}
    </label>
  );
}
