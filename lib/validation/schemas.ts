import { z } from "zod";

export const trackMetadataSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  artist: z.string().trim().min(1, "Artist is required").max(200),
  album: z.string().trim().min(1, "Album is required").max(200),
  albumArtist: z.string().trim().max(200).optional(),
  genre: z.string().trim().max(100).optional(),
  year: z
    .number()
    .int()
    .min(1000, "Enter a valid year")
    .max(new Date().getFullYear() + 1, "Year is too far in the future")
    .optional(),
  trackNumber: z.number().int().min(1).max(999).optional(),
  discNumber: z.number().int().min(1).max(99).optional(),
  lyrics: z.string().max(20000).optional(),
});

export const trackEditFormSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  artist: z.string().trim().min(1, "Artist is required").max(200),
  album: z.string().trim().min(1, "Album is required").max(200),
  albumArtist: z.string().trim().max(200),
  genre: z.string().trim().max(100),
  year: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || (/^\d{4}$/.test(value) && Number(value) >= 1000),
      "Enter a four-digit year",
    ),
  trackNumber: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || /^\d{1,3}$/.test(value),
      "Enter a track number between 1 and 999",
    ),
  discNumber: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || /^\d{1,2}$/.test(value),
      "Enter a disc number between 1 and 99",
    ),
  lyrics: z.string().max(20000, "Lyrics are too long"),
});

export type TrackEditFormValues = z.infer<typeof trackEditFormSchema>;

export const playlistSchema = z.object({
  name: z.string().trim().min(1, "Playlist name is required").max(100),
  description: z.string().trim().max(500),
});

export const playlistImportSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().max(500).optional().default(""),
  favorite: z.boolean().optional().default(false),
  tracks: z
    .array(
      z.object({
        id: z.string().optional(),
        title: z.string().optional(),
        artist: z.string().optional(),
        fileName: z.string().optional(),
      }),
    )
    .optional()
    .default([]),
});

export const libraryBackupSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string(),
  tracks: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      artist: z.string(),
      album: z.string(),
      fileName: z.string(),
      fileHash: z.string(),
      favorite: z.boolean().optional(),
      playCount: z.number().optional(),
      lyrics: z.string().optional(),
    }).passthrough(),
  ),
  playlists: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      description: z.string().optional(),
      trackIds: z.array(z.string()),
      favorite: z.boolean().optional(),
    }).passthrough(),
  ),
  settings: z.record(z.string(), z.unknown()).optional().default({}),
});
