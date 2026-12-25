import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  buildSpotifyAuthorizeUrl,
  createCodeChallenge,
  generateCodeVerifier,
  generateState,
} from "@/lib/integrations/spotify/pkce";
import {
  COOKIE_STATE,
  COOKIE_VERIFIER,
  cookieOptions,
  getSpotifyClientId,
  getSpotifyRedirectUri,
} from "@/lib/integrations/spotify/server";

export async function GET(request: Request) {
  const clientId = getSpotifyClientId();
  if (!clientId) {
    return NextResponse.redirect(
      new URL("/integrations?spotify=not_configured", request.url),
    );
  }

  const verifier = generateCodeVerifier();
  const state = generateState();
  const challenge = await createCodeChallenge(verifier);

  const store = await cookies();
  store.set(COOKIE_VERIFIER, verifier, cookieOptions(request, 60 * 10));
  store.set(COOKIE_STATE, state, cookieOptions(request, 60 * 10));

  const authorizeUrl = buildSpotifyAuthorizeUrl({
    clientId,
    redirectUri: getSpotifyRedirectUri(request),
    state,
    codeChallenge: challenge,
  });

  return NextResponse.redirect(authorizeUrl);
}
