import { NextResponse } from "next/server";
import {
  fetchSpotifyProfile,
  isSpotifyConfigured,
} from "@/lib/integrations/spotify/server";

export async function GET(request: Request) {
  if (!isSpotifyConfigured()) {
    return NextResponse.json(
      { error: "Spotify is not configured on this server." },
      { status: 400 },
    );
  }
  const profile = await fetchSpotifyProfile(request);
  if (!profile) {
    return NextResponse.json(
      { error: "Not connected to Spotify." },
      { status: 401 },
    );
  }
  return NextResponse.json(profile);
}
