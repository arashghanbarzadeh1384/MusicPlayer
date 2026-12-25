import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  COOKIE_STATE,
  COOKIE_VERIFIER,
  exchangeCodeForTokens,
  setSpotifySession,
} from "@/lib/integrations/spotify/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const error = url.searchParams.get("error");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const redirect = (status: string) =>
    NextResponse.redirect(new URL(`/integrations?spotify=${status}`, request.url));

  if (error) return redirect("denied");
  if (!code || !state) return redirect("error");

  const store = await cookies();
  const savedState = store.get(COOKIE_STATE)?.value;
  const verifier = store.get(COOKIE_VERIFIER)?.value;
  store.delete(COOKIE_STATE);
  store.delete(COOKIE_VERIFIER);

  if (!savedState || savedState !== state || !verifier) {
    return redirect("state_mismatch");
  }

  const tokens = await exchangeCodeForTokens({ code, verifier, request });
  if (!tokens) return redirect("error");

  await setSpotifySession(request, tokens);
  return redirect("connected");
}
