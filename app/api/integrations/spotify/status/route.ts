import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  fetchSpotifyProfile,
  isSpotifyConfigured,
} from "@/lib/integrations/spotify/server";
import type { SpotifyStatusResponse } from "@/lib/integrations/types";

export async function GET(request: Request) {
  await cookies();
  const configured = isSpotifyConfigured();
  if (!configured) {
    return NextResponse.json<SpotifyStatusResponse>({
      configured: false,
      connected: false,
    });
  }

  let profile;
  try {
    profile = await fetchSpotifyProfile(request);
  } catch {
    profile = null;
  }

  return NextResponse.json<SpotifyStatusResponse>({
    configured,
    connected: Boolean(profile),
    profile: profile ?? undefined,
  });
}
