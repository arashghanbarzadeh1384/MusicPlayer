import { playlistImportSchema } from "@/lib/validation/schemas";
import type {
  Playlist,
  SmartPlaylist,
  Track,
} from "@/lib/types";
import { normalizeText, stripFileExtension } from "@/lib/utils";

export interface ParsedPlaylist {
  name: string;
  description: string;
  favorite: boolean;
  trackIds: string[];
}

function matchTrack(
  tracks: Track[],
  input: { id?: string; title?: string; artist?: string; fileName?: string },
): Track | undefined {
  if (input.id) {
    const byId = tracks.find((track) => track.id === input.id);
    if (byId) return byId;
  }
  if (input.fileName) {
    const target = normalizeText(input.fileName.split(/[\\/]/).pop() ?? "");
    const byFile = tracks.find(
      (track) =>
        normalizeText(track.fileName) === target ||
        normalizeText(stripFileExtension(track.fileName)) ===
          normalizeText(stripFileExtension(input.fileName ?? "")),
    );
    if (byFile) return byFile;
  }
  if (input.title && input.artist) {
    const title = normalizeText(input.title);
    const artist = normalizeText(input.artist);
    return tracks.find(
      (track) =>
        normalizeText(track.title) === title &&
        normalizeText(track.artist) === artist,
    );
  }
  if (input.title) {
    const title = normalizeText(input.title);
    return tracks.find(
      (track) =>
        normalizeText(track.title) === title ||
        normalizeText(stripFileExtension(track.fileName)) === title,
    );
  }
  return undefined;
}

export function parsePlaylistText(
  text: string,
  fileName: string,
  tracks: Track[],
): ParsedPlaylist {
  const lowerName = fileName.toLowerCase();
  if (lowerName.endsWith(".json")) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error("This playlist file is not valid JSON.");
    }
    const result = playlistImportSchema.safeParse(parsed);
    if (!result.success) {
      throw new Error("This is not a valid NOIR playlist file.");
    }
    const trackIds = result.data.tracks
      .map((input) => matchTrack(tracks, input)?.id)
      .filter((id): id is string => Boolean(id));
    return {
      name: result.data.name,
      description: result.data.description,
      favorite: result.data.favorite,
      trackIds: [...new Set(trackIds)],
    };
  }

  const lines = text.split(/\r?\n/);
  const trackIds: string[] = [];
  let pendingTitle = "";
  let pendingArtist = "";
  let pendingFileName = "";

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith("#NOIR:TRACKID:")) {
      const id = line.slice("#NOIR:TRACKID:".length).trim();
      const match = tracks.find((track) => track.id === id);
      if (match) trackIds.push(match.id);
      continue;
    }
    if (line.startsWith("#EXTINF:")) {
      const comma = line.indexOf(",");
      const label = comma >= 0 ? line.slice(comma + 1) : "";
      const separator = label.indexOf(" - ");
      if (separator >= 0) {
        pendingArtist = label.slice(0, separator).trim();
        pendingTitle = label.slice(separator + 3).trim();
      } else {
        pendingTitle = label.trim();
        pendingArtist = "";
      }
      continue;
    }
    if (line.startsWith("#")) continue;

    pendingFileName = line;
    const match = matchTrack(tracks, {
      title: pendingTitle || undefined,
      artist: pendingArtist || undefined,
      fileName: pendingFileName,
    });
    if (match) trackIds.push(match.id);
    pendingTitle = "";
    pendingArtist = "";
    pendingFileName = "";
  }

  return {
    name: stripFileExtension(fileName),
    description: "",
    favorite: false,
    trackIds: [...new Set(trackIds)],
  };
}

export function serializePlaylistJson(
  playlist: Playlist,
  tracks: Track[],
): string {
  const trackMap = new Map(tracks.map((track) => [track.id, track]));
  return JSON.stringify(
    {
      name: playlist.name,
      description: playlist.description,
      favorite: playlist.favorite,
      tracks: playlist.trackIds
        .map((id) => trackMap.get(id))
        .filter((track): track is Track => Boolean(track))
        .map((track) => ({
          id: track.id,
          title: track.title,
          artist: track.artist,
          album: track.album,
          fileName: track.fileName,
          duration: track.duration,
        })),
    },
    null,
    2,
  );
}

export function serializePlaylistM3u(
  playlist: Playlist,
  tracks: Track[],
): string {
  const trackMap = new Map(tracks.map((track) => [track.id, track]));
  const lines = ["#EXTM3U", `#PLAYLIST:${playlist.name}`];
  for (const id of playlist.trackIds) {
    const track = trackMap.get(id);
    if (!track) continue;
    lines.push(
      `#EXTINF:${Math.round(track.duration)},${track.artist} - ${track.title}`,
    );
    lines.push(`#NOIR:TRACKID:${track.id}`);
    lines.push(track.fileName);
  }
  return lines.join("\n");
}

export function buildSmartPlaylists(tracks: Track[]): SmartPlaylist[] {
  const byRecent = [...tracks].sort((a, b) => b.addedAt - a.addedAt);
  const mostPlayed = tracks
    .filter((track) => track.playCount > 0)
    .sort((a, b) => b.playCount - a.playCount || b.addedAt - a.addedAt);
  const favorites = tracks.filter((track) => track.favorite);
  const recentlyPlayed = tracks
    .filter((track) => Boolean(track.lastPlayedAt))
    .sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0));
  const neverPlayed = tracks
    .filter((track) => track.playCount === 0)
    .sort((a, b) => b.addedAt - a.addedAt);

  return [
    {
      id: "smart:recently-added",
      name: "Recently Added",
      description: "The newest additions to your library.",
      trackIds: byRecent.slice(0, 50).map((track) => track.id),
    },
    {
      id: "smart:most-played",
      name: "Most Played",
      description: "The tracks you return to most often.",
      trackIds: mostPlayed.slice(0, 50).map((track) => track.id),
    },
    {
      id: "smart:favorites",
      name: "Favorite Songs",
      description: "Everything you have marked with a heart.",
      trackIds: favorites.map((track) => track.id),
    },
    {
      id: "smart:recently-played",
      name: "Recently Played",
      description: "Your latest listening sessions.",
      trackIds: recentlyPlayed.slice(0, 50).map((track) => track.id),
    },
    {
      id: "smart:never-played",
      name: "Never Played",
      description: "Tracks waiting for their first listen.",
      trackIds: neverPlayed.slice(0, 100).map((track) => track.id),
    },
  ];
}
