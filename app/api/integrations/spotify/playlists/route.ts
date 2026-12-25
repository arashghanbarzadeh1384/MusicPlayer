import { NextResponse } from "next/server";
import {
  fetchSpotifyPlaylists,
  isSpotifyConfigured,
} from "@/lib/integrations/spotify/server";

export async function GET(request: Request) {
  if (!isSpotifyConfigured()) {
    return NextResponse.json(
      { error: "Spotify is not configured on this server." },
      { status: 400 },
    );
  }
  const playlists = await fetchSpotifyPlaylists(request);
  if (!playlists) {
    return NextResponse.json(
      { error: "Could not load Spotify playlists. Reconnect your account." },
      { status: 401 },
    );
  }
  return NextResponse.json({ playlists });
}
