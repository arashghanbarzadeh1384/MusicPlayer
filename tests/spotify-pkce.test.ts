import { describe, expect, it } from "vitest";
import {
  buildSpotifyAuthorizeUrl,
  createCodeChallenge,
  generateCodeVerifier,
  generateState,
} from "@/lib/integrations/spotify/pkce";

describe("Spotify PKCE helpers", () => {
  it("generates URL-safe verifier and state", () => {
    const verifier = generateCodeVerifier();
    expect(verifier.length).toBeGreaterThanOrEqual(43);
    expect(verifier).toMatch(/^[A-Za-z0-9\-._~]+$/);
    expect(generateState()).not.toBe(generateState());
  });

  it("creates the RFC 7636 S256 challenge for a known verifier", async () => {
    const challenge = await createCodeChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk");
    expect(challenge).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  });

  it("builds the authorize URL with PKCE parameters", () => {
    const url = new URL(
      buildSpotifyAuthorizeUrl({
        clientId: "client-id",
        redirectUri: "http://localhost:3000/api/integrations/spotify/callback",
        state: "state-123",
        codeChallenge: "challenge-123",
      }),
    );
    expect(url.origin + url.pathname).toBe(
      "https://accounts.spotify.com/authorize",
    );
    expect(url.searchParams.get("client_id")).toBe("client-id");
    expect(url.searchParams.get("response_type")).toBe("code");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("code_challenge")).toBe("challenge-123");
    expect(url.searchParams.get("state")).toBe("state-123");
    expect(url.searchParams.get("redirect_uri")).toContain(
      "/api/integrations/spotify/callback",
    );
  });
});
