import { cookies } from "next/headers";
import type {
  SpotifyPlaylistSummary,
  SpotifyProfile,
} from "@/lib/integrations/types";

const COOKIE_ACCESS = "noir_spotify_access";
const COOKIE_REFRESH = "noir_spotify_refresh";
const COOKIE_EXPIRES = "noir_spotify_expires";
export const COOKIE_VERIFIER = "noir_spotify_verifier";
export const COOKIE_STATE = "noir_spotify_state";

const TOKEN_ENDPOINT = "https://accounts.spotify.com/api/token";
const API_BASE = "https://api.spotify.com/v1";

interface SpotifyTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
}

interface SpotifyApiProfile {
  id: string;
  display_name?: string | null;
  email?: string;
  images?: Array<{ url: string }>;
  product?: string;
  country?: string;
  followers?: { total: number };
}

interface SpotifyApiPlaylist {
  id: string;
  name: string;
  description?: string | null;
  public?: boolean | null;
  external_urls?: { spotify?: string };
  images?: Array<{ url: string }>;
  owner?: { display_name?: string | null };
  tracks?: { total?: number };
}

export function getSpotifyClientId(): string | undefined {
  return process.env.SPOTIFY_CLIENT_ID?.trim() || undefined;
}

export function getSpotifyClientSecret(): string | undefined {
  return process.env.SPOTIFY_CLIENT_SECRET?.trim() || undefined;
}

export function isSpotifyConfigured(): boolean {
  return Boolean(getSpotifyClientId());
}

export function getSpotifyRedirectUri(request: Request): string {
  return (
    process.env.SPOTIFY_REDIRECT_URI?.trim() ||
    new URL("/api/integrations/spotify/callback", request.url).toString()
  );
}

function isSecureRequest(request: Request): boolean {
  return new URL(request.url).protocol === "https:";
}

export function cookieOptions(request: Request, maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isSecureRequest(request),
    path: "/",
    maxAge,
  };
}

function tokenRequestHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/x-www-form-urlencoded",
  };
  const clientId = getSpotifyClientId();
  const clientSecret = getSpotifyClientSecret();
  if (clientId && clientSecret) {
    headers.Authorization = `Basic ${btoa(`${clientId}:${clientSecret}`)}`;
  }
  return headers;
}

export async function exchangeCodeForTokens(params: {
  code: string;
  verifier: string;
  request: Request;
}): Promise<SpotifyTokenResponse | null> {
  const clientId = getSpotifyClientId();
  if (!clientId) return null;
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code: params.code,
    redirect_uri: getSpotifyRedirectUri(params.request),
    client_id: clientId,
    code_verifier: params.verifier,
  });
  const response = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: tokenRequestHeaders(),
    body,
    cache: "no-store",
  });
  if (!response.ok) return null;
  return (await response.json()) as SpotifyTokenResponse;
}

async function refreshTokens(
  refreshToken: string,
): Promise<SpotifyTokenResponse | null> {
  const clientId = getSpotifyClientId();
  if (!clientId) return null;
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: clientId,
  });
  const response = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: tokenRequestHeaders(),
    body,
    cache: "no-store",
  });
  if (!response.ok) return null;
  return (await response.json()) as SpotifyTokenResponse;
}

export async function setSpotifySession(
  request: Request,
  tokens: SpotifyTokenResponse,
): Promise<void> {
  const store = await cookies();
  store.set(
    COOKIE_ACCESS,
    tokens.access_token,
    cookieOptions(request, tokens.expires_in),
  );
  store.set(
    COOKIE_EXPIRES,
    String(Date.now() + tokens.expires_in * 1000),
    cookieOptions(request, tokens.expires_in),
  );
  if (tokens.refresh_token) {
    store.set(
      COOKIE_REFRESH,
      tokens.refresh_token,
      cookieOptions(request, 60 * 60 * 24 * 30),
    );
  }
}

export async function clearSpotifySession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_ACCESS);
  store.delete(COOKIE_REFRESH);
  store.delete(COOKIE_EXPIRES);
  store.delete(COOKIE_VERIFIER);
  store.delete(COOKIE_STATE);
}

export async function getSpotifyAccessToken(
  request: Request,
): Promise<string | null> {
  const store = await cookies();
  const access = store.get(COOKIE_ACCESS)?.value;
  const expiresAt = Number(store.get(COOKIE_EXPIRES)?.value ?? 0);
  if (access && Date.now() < expiresAt - 60_000) return access;
  const refresh = store.get(COOKIE_REFRESH)?.value;
  if (!refresh) return null;
  const tokens = await refreshTokens(refresh);
  if (!tokens) return null;
  store.set(
    COOKIE_ACCESS,
    tokens.access_token,
    cookieOptions(request, tokens.expires_in),
  );
  store.set(
    COOKIE_EXPIRES,
    String(Date.now() + tokens.expires_in * 1000),
    cookieOptions(request, tokens.expires_in),
  );
  if (tokens.refresh_token) {
    store.set(
      COOKIE_REFRESH,
      tokens.refresh_token,
      cookieOptions(request, 60 * 60 * 24 * 30),
    );
  }
  return tokens.access_token;
}

async function fetchSpotify<T>(
  request: Request,
  path: string,
): Promise<T | null> {
  const token = await getSpotifyAccessToken(request);
  if (!token) return null;
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) return null;
  return (await response.json()) as T;
}

function mapProfile(profile: SpotifyApiProfile): SpotifyProfile {
  return {
    id: profile.id,
    displayName: profile.display_name || "Spotify user",
    email: profile.email,
    imageUrl: profile.images?.[0]?.url,
    product: profile.product,
    country: profile.country,
    followers: profile.followers?.total,
  };
}

export async function fetchSpotifyProfile(
  request: Request,
): Promise<SpotifyProfile | null> {
  const profile = await fetchSpotify<SpotifyApiProfile>(request, "/me");
  return profile ? mapProfile(profile) : null;
}

export async function fetchSpotifyPlaylists(
  request: Request,
): Promise<SpotifyPlaylistSummary[] | null> {
  const data = await fetchSpotify<{ items: SpotifyApiPlaylist[] }>(
    request,
    "/me/playlists?limit=50",
  );
  if (!data) return null;
  return data.items
    .filter((item) => Boolean(item?.id))
    .map((playlist) => ({
      id: playlist.id,
      name: playlist.name || "Untitled playlist",
      description: playlist.description ?? "",
      trackCount: playlist.tracks?.total ?? 0,
      ownerName: playlist.owner?.display_name || "Spotify",
      imageUrl: playlist.images?.[0]?.url,
      isPublic: playlist.public ?? false,
      externalUrl: playlist.external_urls?.spotify,
    }));
}

export async function fetchSpotifySavedTracks(
  request: Request,
): Promise<Array<{ id: string; title: string; artist: string; album: string }> | null> {
  const data = await fetchSpotify<{
    items: Array<{
      track?: {
        id?: string;
        name?: string;
        artists?: Array<{ name: string }>;
        album?: { name?: string };
      };
    }>;
  }>(request, "/me/tracks?limit=50");
  if (!data) return null;
  return data.items
    .filter((item) => Boolean(item.track?.id))
    .map((item) => ({
      id: item.track?.id ?? "",
      title: item.track?.name || "Untitled",
      artist: item.track?.artists?.map((artist) => artist.name).join(", ") || "Unknown Artist",
      album: item.track?.album?.name || "Unknown Album",
    }));
}
