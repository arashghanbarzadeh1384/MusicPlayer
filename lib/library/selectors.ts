import type {
  AlbumSummary,
  ArtistSummary,
  Playlist,
  Track,
} from "@/lib/types";
import { normalizeText } from "@/lib/utils";

export function getAlbumKey(track: Pick<Track, "artist" | "album">): string {
  return `${normalizeText(track.artist)}::${normalizeText(track.album)}`;
}

export function buildAlbums(tracks: Track[]): AlbumSummary[] {
  const groups = new Map<string, Track[]>();
  for (const track of tracks) {
    const key = getAlbumKey(track);
    const group = groups.get(key);
    if (group) group.push(track);
    else groups.set(key, [track]);
  }

  return Array.from(groups.entries()).map(([key, group]) => {
    const representative =
      group.find((track) => track.hasArtwork) ?? group[0];
    return {
      key,
      name: group[0].album,
      artist: group[0].artist,
      year: group.find((track) => track.year)?.year,
      trackCount: group.length,
      duration: group.reduce((sum, track) => sum + track.duration, 0),
      lastPlayedAt: group.reduce<number | undefined>(
        (latest, track) =>
          track.lastPlayedAt && (!latest || track.lastPlayedAt > latest)
            ? track.lastPlayedAt
            : latest,
        undefined,
      ),
      representativeTrackId: representative.id,
      hasArtwork: representative.hasArtwork,
    };
  });
}

export function getAlbumTracks(tracks: Track[], key: string): Track[] {
  return tracks
    .filter((track) => getAlbumKey(track) === key)
    .sort(
      (a, b) =>
        (a.discNumber ?? 1) - (b.discNumber ?? 1) ||
        (a.trackNumber ?? 9999) - (b.trackNumber ?? 9999) ||
        a.title.localeCompare(b.title),
    );
}

export function buildArtists(tracks: Track[]): ArtistSummary[] {
  const groups = new Map<string, Track[]>();
  for (const track of tracks) {
    const key = normalizeText(track.artist);
    const group = groups.get(key);
    if (group) group.push(track);
    else groups.set(key, [track]);
  }

  return Array.from(groups.values()).map((group) => {
    const representative =
      group.find((track) => track.hasArtwork) ?? group[0];
    return {
      name: group[0].artist,
      trackCount: group.length,
      albumCount: new Set(group.map((track) => getAlbumKey(track))).size,
      playCount: group.reduce((sum, track) => sum + track.playCount, 0),
      lastPlayedAt: group.reduce<number | undefined>(
        (latest, track) =>
          track.lastPlayedAt && (!latest || track.lastPlayedAt > latest)
            ? track.lastPlayedAt
            : latest,
        undefined,
      ),
      representativeTrackId: representative.id,
      hasArtwork: representative.hasArtwork,
    };
  });
}

export function getArtistTracks(tracks: Track[], artistName: string): Track[] {
  const key = normalizeText(artistName);
  return tracks
    .filter((track) => normalizeText(track.artist) === key)
    .sort((a, b) => b.addedAt - a.addedAt);
}

export function getTracksByIds(tracks: Track[], ids: string[]): Track[] {
  const map = new Map(tracks.map((track) => [track.id, track]));
  return ids
    .map((id) => map.get(id))
    .filter((track): track is Track => Boolean(track));
}

export function getPlaylistDuration(tracks: Track[], playlist: Playlist): number {
  const map = new Map(tracks.map((track) => [track.id, track]));
  return playlist.trackIds.reduce(
    (sum, id) => sum + (map.get(id)?.duration ?? 0),
    0,
  );
}

export function getTotalDuration(tracks: Track[]): number {
  return tracks.reduce((sum, track) => sum + track.duration, 0);
}
