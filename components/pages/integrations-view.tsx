"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Info,
  ListMusic,
  Loader2,
  Music2,
  RefreshCw,
  ShieldCheck,
  Unplug,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { integrationProviders } from "@/lib/integrations/registry";
import type {
  IntegrationProvider,
  SpotifyPlaylistSummary,
  SpotifyStatusResponse,
} from "@/lib/integrations/types";
import { cn } from "@/lib/utils";

const callbackMessages: Record<string, { text: string; tone: "success" | "danger" }> = {
  connected: { text: "Spotify connected successfully.", tone: "success" },
  denied: { text: "Spotify authorization was cancelled.", tone: "danger" },
  error: { text: "Spotify sign-in failed. Please try again.", tone: "danger" },
  state_mismatch: {
    text: "Spotify sign-in could not be verified. Please try again.",
    tone: "danger",
  },
  not_configured: {
    text: "Spotify is not configured on this server. Add SPOTIFY_CLIENT_ID to enable it.",
    tone: "danger",
  },
};

export function IntegrationsView() {
  const searchParams = useSearchParams();
  const callbackStatus = searchParams.get("spotify");
  const [status, setStatus] = useState<SpotifyStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [playlists, setPlaylists] = useState<SpotifyPlaylistSummary[] | null>(
    null,
  );
  const [playlistsError, setPlaylistsError] = useState<string | null>(null);
  const [playlistsLoading, setPlaylistsLoading] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      const response = await fetch("/api/integrations/spotify/status", {
        cache: "no-store",
      });
      if (!response.ok) throw new Error("status failed");
      setStatus((await response.json()) as SpotifyStatusResponse);
    } catch {
      setStatus({
        configured: false,
        connected: false,
        error: "Could not reach the Spotify status endpoint.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadStatus();
  }, [loadStatus]);

  const loadPlaylists = async () => {
    setPlaylistsLoading(true);
    setPlaylistsError(null);
    try {
      const response = await fetch("/api/integrations/spotify/playlists", {
        cache: "no-store",
      });
      const data = (await response.json()) as {
        playlists?: SpotifyPlaylistSummary[];
        error?: string;
      };
      if (!response.ok || !data.playlists) {
        throw new Error(data.error || "Could not load Spotify playlists.");
      }
      setPlaylists(data.playlists);
    } catch (error) {
      setPlaylistsError(
        error instanceof Error
          ? error.message
          : "Could not load Spotify playlists.",
      );
    } finally {
      setPlaylistsLoading(false);
    }
  };

  const disconnect = async () => {
    setBusy(true);
    try {
      await fetch("/api/integrations/spotify/disconnect", { method: "POST" });
      setPlaylists(null);
      setPlaylistsError(null);
      await loadStatus();
    } finally {
      setBusy(false);
    }
  };

  const callbackMessage = callbackStatus
    ? callbackMessages[callbackStatus]
    : undefined;

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="Connections"
        title="Integrations"
        description="Connect external music services to NOIR. External services stay separate from your local library, and NOIR never downloads or copies their audio."
      />

      {callbackMessage ? (
        <div
          className={cn(
            "mb-6 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm",
            callbackMessage.tone === "success"
              ? "border-[rgba(127,196,155,0.25)] bg-[rgba(127,196,155,0.07)] text-[var(--success)]"
              : "border-[rgba(227,107,107,0.25)] bg-[rgba(227,107,107,0.07)] text-[var(--danger)]",
          )}
        >
          {callbackMessage.tone === "success" ? (
            <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
          ) : (
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
          )}
          <span>{callbackMessage.text}</span>
        </div>
      ) : null}

      <div className="space-y-4">
        {integrationProviders.map((provider) => (
          <ProviderCard
            key={provider.id}
            provider={provider}
            spotifyStatus={status}
            spotifyLoading={loading}
            busy={busy}
            playlists={playlists}
            playlistsLoading={playlistsLoading}
            playlistsError={playlistsError}
            onDisconnect={() => void disconnect()}
            onLoadPlaylists={() => void loadPlaylists()}
            onRefresh={() => void loadStatus()}
          />
        ))}
      </div>

      <p className="mt-8 flex items-start gap-2 text-xs leading-5 text-[var(--text-faint)]">
        <ShieldCheck size={14} className="mt-0.5 shrink-0" />
        Spotify credentials are handled server-side. Access tokens are stored in
        HTTP-only cookies and never exposed to client-side JavaScript.
      </p>
    </div>
  );
}

interface ProviderCardProps {
  provider: IntegrationProvider;
  spotifyStatus: SpotifyStatusResponse | null;
  spotifyLoading: boolean;
  busy: boolean;
  playlists: SpotifyPlaylistSummary[] | null;
  playlistsLoading: boolean;
  playlistsError: string | null;
  onDisconnect: () => void;
  onLoadPlaylists: () => void;
  onRefresh: () => void;
}

function ProviderCard({
  provider,
  spotifyStatus,
  spotifyLoading,
  busy,
  playlists,
  playlistsLoading,
  playlistsError,
  onDisconnect,
  onLoadPlaylists,
  onRefresh,
}: ProviderCardProps) {
  const isSpotify = provider.id === "spotify";
  const configured = spotifyStatus?.configured ?? false;
  const connected = spotifyStatus?.connected ?? false;

  let badge: { label: string; tone: "success" | "accent" | "default" | "outline" };
  if (provider.availability === "coming_soon") {
    badge = { label: "Coming Soon", tone: "outline" };
  } else if (provider.availability === "unsupported") {
    badge = { label: "Unsupported", tone: "outline" };
  } else if (!isSpotify) {
    badge = { label: "Available", tone: "accent" };
  } else if (spotifyLoading) {
    badge = { label: "Checking…", tone: "default" };
  } else if (connected) {
    badge = { label: "Connected", tone: "success" };
  } else if (configured) {
    badge = { label: "Available", tone: "accent" };
  } else {
    badge = { label: "Not Configured", tone: "outline" };
  }

  return (
    <section className="surface rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]">
            <Music2 size={19} strokeWidth={1.6} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-[var(--text)]">
                {provider.name}
              </h2>
              <Badge tone={badge.tone}>{badge.label}</Badge>
            </div>
            <p className="mt-1 text-xs font-medium text-[var(--text-muted)]">
              {provider.tagline}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {isSpotify && configured && !connected && !spotifyLoading ? (
            <a
              href="/api/integrations/spotify/auth"
              className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[var(--text)] px-3 text-xs font-semibold text-[#090909] shadow-[0_8px_24px_rgba(0,0,0,0.22)] transition-all duration-200 hover:bg-white active:scale-[0.98]"
            >
              Connect Spotify
            </a>
          ) : null}
          {isSpotify && connected ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={onLoadPlaylists}
                disabled={playlistsLoading}
              >
                {playlistsLoading ? (
                  <Loader2 size={14} className="spin" />
                ) : (
                  <ListMusic size={14} />
                )}
                Load playlists
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onDisconnect}
                disabled={busy}
              >
                {busy ? (
                  <Loader2 size={14} className="spin" />
                ) : (
                  <Unplug size={14} />
                )}
                Disconnect
              </Button>
            </>
          ) : null}
          {isSpotify && !spotifyLoading ? (
            <Button variant="ghost" size="sm" onClick={onRefresh}>
              <RefreshCw size={14} />
              Refresh
            </Button>
          ) : null}
        </div>
      </div>

      <p className="mt-4 text-sm leading-6 text-[var(--text-muted)]">
        {provider.description}
      </p>

      {isSpotify && connected && spotifyStatus?.profile ? (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-4 py-3">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
            <CheckCircle2 size={16} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[var(--text)]">
              {spotifyStatus.profile.displayName}
            </p>
            <p className="truncate text-xs text-[var(--text-muted)]">
              {spotifyStatus.profile.email || "Spotify account"}
              {spotifyStatus.profile.product
                ? ` · ${spotifyStatus.profile.product}`
                : ""}
            </p>
          </div>
        </div>
      ) : null}

      {isSpotify && !configured && !spotifyLoading ? (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-4 py-3 text-xs leading-5 text-[var(--text-muted)]">
          <Info size={14} className="mt-0.5 shrink-0" />
          <span>
            Set <code className="font-mono text-[var(--text)]">SPOTIFY_CLIENT_ID</code>{" "}
            in your environment, then restart the server. Add the redirect URI{" "}
            <code className="font-mono text-[var(--text)]">
              /api/integrations/spotify/callback
            </code>{" "}
            in the Spotify Developer Dashboard.
          </span>
        </div>
      ) : null}

      {isSpotify && playlistsError ? (
        <p className="mt-4 text-xs text-[var(--danger)]">{playlistsError}</p>
      ) : null}

      {isSpotify && playlists ? (
        <div className="mt-4">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-faint)]">
            Spotify playlists · read-only
          </p>
          {playlists.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              No Spotify playlists were found for this account.
            </p>
          ) : (
            <div className="max-h-72 space-y-1 overflow-y-auto rounded-xl border border-[var(--border)] p-1.5">
              {playlists.map((playlist) => (
                <div
                  key={playlist.id}
                  className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-[var(--surface-2)]"
                >
                  {playlist.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={playlist.imageUrl}
                      alt=""
                      className="h-9 w-9 shrink-0 rounded-md object-cover"
                    />
                  ) : (
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-[var(--surface-2)] text-[var(--text-faint)]">
                      <ListMusic size={15} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[var(--text)]">
                      {playlist.name}
                    </p>
                    <p className="truncate text-[10px] text-[var(--text-faint)]">
                      {playlist.trackCount} tracks · {playlist.ownerName}
                    </p>
                  </div>
                  {playlist.externalUrl ? (
                    <a
                      href={playlist.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-md p-1.5 text-[var(--text-faint)] transition-colors hover:bg-[var(--surface-3)] hover:text-[var(--text)]"
                      aria-label={`Open ${playlist.name} in Spotify`}
                    >
                      <ExternalLink size={14} />
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          )}
          <p className="mt-2 text-[11px] leading-5 text-[var(--text-faint)]">
            Spotify content is separate from your local library. Playback is not
            enabled because it requires the Spotify Web Playback SDK and a
            Premium account.
          </p>
        </div>
      ) : null}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {provider.capabilities.length > 0 ? (
          <div>
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-faint)]">
              Capabilities
            </p>
            <ul className="space-y-1">
              {provider.capabilities.map((capability) => (
                <li
                  key={capability}
                  className="flex items-start gap-2 text-xs leading-5 text-[var(--text-muted)]"
                >
                  <CheckCircle2
                    size={13}
                    className="mt-0.5 shrink-0 text-[var(--success)]"
                  />
                  {capability}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div>
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-faint)]">
            Limitations
          </p>
          <ul className="space-y-1">
            {provider.limitations.map((limitation) => (
              <li
                key={limitation}
                className="flex items-start gap-2 text-xs leading-5 text-[var(--text-muted)]"
              >
                <Info
                  size={13}
                  className="mt-0.5 shrink-0 text-[var(--text-faint)]"
                />
                {limitation}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <a
        href={provider.docsUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
      >
        Official documentation
        <ExternalLink size={12} />
      </a>
    </section>
  );
}
