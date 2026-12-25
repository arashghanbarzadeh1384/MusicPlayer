export type ProviderAvailability = "available" | "coming_soon" | "unsupported";

export type ProviderConnectionState =
  | "connected"
  | "not_connected"
  | "available"
  | "coming_soon"
  | "unsupported";

export interface IntegrationProvider {
  id: string;
  name: string;
  tagline: string;
  description: string;
  availability: ProviderAvailability;
  capabilities: string[];
  limitations: string[];
  docsUrl: string;
  authType?: "oauth-pkce";
}

export interface SpotifyProfile {
  id: string;
  displayName: string;
  email?: string;
  imageUrl?: string;
  product?: string;
  country?: string;
  followers?: number;
}

export interface SpotifyPlaylistSummary {
  id: string;
  name: string;
  description: string;
  trackCount: number;
  ownerName: string;
  imageUrl?: string;
  isPublic: boolean;
  externalUrl?: string;
}

export interface SpotifyStatusResponse {
  configured: boolean;
  connected: boolean;
  profile?: SpotifyProfile;
  error?: string;
}
