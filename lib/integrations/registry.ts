import type { IntegrationProvider } from "@/lib/integrations/types";

export const integrationProviders: IntegrationProvider[] = [
  {
    id: "spotify",
    name: "Spotify",
    tagline: "Connect your Spotify account",
    description:
      "Sign in with Spotify to browse your profile and playlists inside NOIR. Spotify content stays separate from your local library and is never downloaded or copied.",
    availability: "available",
    authType: "oauth-pkce",
    capabilities: [
      "OAuth 2.0 Authorization Code flow with PKCE",
      "Read your Spotify profile",
      "Browse your playlists and saved tracks",
      "Read-only metadata display inside NOIR",
    ],
    limitations: [
      "Spotify audio cannot be downloaded or stored locally.",
      "In-app playback requires the Spotify Web Playback SDK, a Premium account, and an active Spotify session. NOIR does not enable playback unless those conditions are met.",
      "Requires SPOTIFY_CLIENT_ID to be configured on the server.",
    ],
    docsUrl: "https://developer.spotify.com/documentation/web-api",
  },
  {
    id: "apple-music",
    name: "Apple Music",
    tagline: "Apple Music integration is planned",
    description:
      "Apple Music requires a MusicKit developer token and an Apple Developer Program membership. This integration is not implemented yet.",
    availability: "coming_soon",
    capabilities: [
      "Planned: catalog search and library browsing via MusicKit",
      "Planned: playback through MusicKit when authorized",
    ],
    limitations: [
      "Not implemented. No connection button is shown to avoid a non-functional action.",
      "Requires an Apple Developer token issued server-side.",
    ],
    docsUrl: "https://developer.apple.com/documentation/musickitjs",
  },
  {
    id: "youtube-music",
    name: "YouTube Music",
    tagline: "No official public API",
    description:
      "YouTube Music does not offer an official public API for library access or playback. NOIR will not use unofficial or reverse-engineered methods.",
    availability: "unsupported",
    capabilities: [],
    limitations: [
      "No official public API for library, playlists, or playback.",
      "Unofficial extraction is not supported by design.",
    ],
    docsUrl: "https://developers.google.com/youtube",
  },
];

export function getIntegrationProvider(
  id: string,
): IntegrationProvider | undefined {
  return integrationProviders.find((provider) => provider.id === id);
}
