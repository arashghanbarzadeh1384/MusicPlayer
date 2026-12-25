import type { AlbumSummary, ArtistSummary, Playlist, Track } from "@/lib/types";
import { normalizeText } from "@/lib/utils";

export interface SearchResults {
  songs: Track[];
  artists: ArtistSummary[];
  albums: AlbumSummary[];
  playlists: Playlist[];
  total: number;
}

function fieldScore(value: string, query: string): number {
  const normalized = normalizeText(value);
  if (!normalized) return 0;
  if (normalized === query) return 100;
  if (normalized.startsWith(query)) return 72;
  if (normalized.split(/\s+/).some((word) => word.startsWith(query))) return 56;
  if (normalized.includes(query)) return 34;
  return 0;
}

export function searchLibrary(
  tracks: Track[],
  playlists: Playlist[],
  artists: ArtistSummary[],
  albums: AlbumSummary[],
  rawQuery: string,
): SearchResults {
  const query = normalizeText(rawQuery);
  if (!query) {
    return { songs: [], artists: [], albums: [], playlists: [], total: 0 };
  }

  const songs = tracks
    .map((track) => ({
      track,
      score:
        fieldScore(track.title, query) * 1.25 +
        fieldScore(track.artist, query) * 0.9 +
        fieldScore(track.album, query) * 0.55 +
        fieldScore(track.genre ?? "", query) * 0.35,
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.track.title.localeCompare(b.track.title))
    .map((item) => item.track);

  const artistResults = artists
    .map((artist) => ({ artist, score: fieldScore(artist.name, query) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.artist);

  const albumResults = albums
    .map((album) => ({
      album,
      score: fieldScore(album.name, query) + fieldScore(album.artist, query) * 0.6,
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.album);

  const playlistResults = playlists
    .map((playlist) => ({
      playlist,
      score:
        fieldScore(playlist.name, query) +
        fieldScore(playlist.description, query) * 0.3,
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.playlist);

  return {
    songs,
    artists: artistResults,
    albums: albumResults,
    playlists: playlistResults,
    total:
      songs.length +
      artistResults.length +
      albumResults.length +
      playlistResults.length,
  };
}
