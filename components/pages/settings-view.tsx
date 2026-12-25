"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AudioWaveform,
  Check,
  DatabaseBackup,
  Download,
  HardDrive,
  Info,
  Keyboard,
  Library,
  Monitor,
  Moon,
  Palette,
  PlayCircle,
  Plug,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { Range } from "@/components/ui/range";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EQ_FREQUENCIES, EQ_PRESETS } from "@/lib/config/constants";
import { parseBackup, serializeBackup } from "@/lib/library/backup";
import { useLibraryStore } from "@/lib/library/library-store";
import { getTotalDuration } from "@/lib/library/selectors";
import {
  getStorageEstimate,
  requestPersistentStorage,
} from "@/lib/library/storage";
import { usePlaylistStore } from "@/lib/playlists/playlist-store";
import { usePlayerStore } from "@/lib/player/player-store";
import {
  useSettingsStore,
  type ThemePreference,
  type VisualizerStyle,
} from "@/lib/settings/settings-store";
import type { LibraryBackup, StorageEstimate } from "@/lib/types";
import { useUIStore } from "@/lib/ui/ui-store";
import {
  cn,
  downloadBlob,
  formatBytes,
  formatLongDuration,
} from "@/lib/utils";

export function SettingsView() {
  const hydrated = useLibraryStore((state) => state.hydrated);
  const tracks = useLibraryStore((state) => state.tracks);
  const clearLibrary = useLibraryStore((state) => state.clearLibrary);
  const restoreMetadata = useLibraryStore((state) => state.restoreMetadata);
  const playlists = usePlaylistStore((state) => state.playlists);
  const restorePlaylists = usePlaylistStore((state) => state.restorePlaylists);
  const clearPlaylists = usePlaylistStore((state) => state.clearPlaylists);
  const openImport = useUIStore((state) => state.openImport);
  const toast = useUIStore((state) => state.toast);
  const setPlayerRate = usePlayerStore((state) => state.setPlaybackRate);

  const theme = useSettingsStore((state) => state.theme);
  const visualizerStyle = useSettingsStore((state) => state.visualizerStyle);
  const visualizerSensitivity = useSettingsStore(
    (state) => state.visualizerSensitivity,
  );
  const eqEnabled = useSettingsStore((state) => state.eqEnabled);
  const eqPreset = useSettingsStore((state) => state.eqPreset);
  const eqBands = useSettingsStore((state) => state.eqBands);
  const playbackRate = useSettingsStore((state) => state.playbackRate);
  const seekStep = useSettingsStore((state) => state.seekStep);
  const restoreSession = useSettingsStore((state) => state.restoreSession);
  const reduceMotion = useSettingsStore((state) => state.reduceMotion);
  const update = useSettingsStore((state) => state.update);
  const setEqBand = useSettingsStore((state) => state.setEqBand);
  const applyEqPreset = useSettingsStore((state) => state.applyEqPreset);
  const resetSettings = useSettingsStore((state) => state.reset);

  const [storage, setStorage] = useState<StorageEstimate | null>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const restoreInputRef = useRef<HTMLInputElement>(null);

  const refreshStorage = useCallback(async () => {
    setStorage(await getStorageEstimate());
  }, []);

  useEffect(() => {
    let active = true;
    void getStorageEstimate().then((estimate) => {
      if (active) setStorage(estimate);
    });
    return () => {
      active = false;
    };
  }, [refreshStorage, tracks.length]);

  if (!hydrated) return <PageSkeleton />;

  const usagePercent =
    storage && storage.quota > 0
      ? Math.min(100, (storage.usage / storage.quota) * 100)
      : 0;

  const handleExport = () => {
    const backup: LibraryBackup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      tracks,
      playlists,
      settings: {
        theme,
        visualizerStyle,
        visualizerSensitivity,
        eqEnabled,
        eqPreset,
        eqBands,
        playbackRate,
        seekStep,
        restoreSession,
        reduceMotion,
      },
    };
    const date = new Date().toISOString().slice(0, 10);
    downloadBlob(
      new Blob([serializeBackup(backup)], { type: "application/json" }),
      `noir-library-${date}.json`,
    );
    toast("Library backup exported", "success");
  };

  const handleRestore = async (file: File) => {
    setBackupBusy(true);
    try {
      const backup = parseBackup(await file.text());
      const restoredTracks = await restoreMetadata(backup);
      const restoredPlaylists = await restorePlaylists(backup.playlists);
      toast(
        `Restored metadata for ${restoredTracks} ${
          restoredTracks === 1 ? "track" : "tracks"
        } and ${restoredPlaylists} ${
          restoredPlaylists === 1 ? "playlist" : "playlists"
        }`,
        "success",
      );
      await refreshStorage();
    } catch (error) {
      toast(
        error instanceof Error ? error.message : "Backup restore failed.",
        "error",
      );
    } finally {
      setBackupBusy(false);
    }
  };

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="Preferences"
        title="Settings"
        description="Tune how NOIR looks, sounds, and stores your music. Every preference is saved on this device."
        actions={
          <Button variant="ghost" onClick={resetSettings}>
            Reset preferences
          </Button>
        }
      />

      <div className="max-w-4xl space-y-4">
        <SettingsSection
          icon={Palette}
          title="Appearance"
          description="Choose the visual atmosphere of NOIR."
        >
          <SettingRow
            label="Theme"
            description="Dark is NOIR's signature look. Light uses warm paper tones."
          >
            <Segmented
              value={theme}
              onChange={(value) => update({ theme: value as ThemePreference })}
              options={[
                { value: "dark", label: "Dark", icon: Moon },
                { value: "light", label: "Light", icon: Sun },
                { value: "system", label: "System", icon: Monitor },
              ]}
            />
          </SettingRow>
          <SettingRow
            label="Reduce motion"
            description="Minimize transitions and animated movement across the interface."
          >
            <Toggle
              checked={reduceMotion}
              onChange={(checked) => update({ reduceMotion: checked })}
              label="Reduce motion"
            />
          </SettingRow>
        </SettingsSection>

        <SettingsSection
          icon={PlayCircle}
          title="Playback"
          description="Control how the player behaves between sessions."
        >
          <SettingRow
            label="Resume last track"
            description="Restore the current track, queue, and position when NOIR opens. Playback still waits for a click."
          >
            <Toggle
              checked={restoreSession}
              onChange={(checked) => update({ restoreSession: checked })}
              label="Resume last track"
            />
          </SettingRow>
          <SettingRow
            label="Seek step"
            description="How far the arrow keys jump when seeking with the keyboard."
          >
            <select
              value={seekStep}
              onChange={(event) => update({ seekStep: Number(event.target.value) })}
              className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
            >
              {[5, 10, 15, 30].map((value) => (
                <option key={value} value={value}>
                  {value} seconds
                </option>
              ))}
            </select>
          </SettingRow>
          <SettingRow
            label="Playback speed"
            description="Changes the actual audio playback rate."
          >
            <div className="flex w-52 items-center gap-3">
              <Range
                aria-label="Playback speed"
                min={0.5}
                max={2}
                step={0.05}
                value={playbackRate}
                progress={((playbackRate - 0.5) / 1.5) * 100}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  update({ playbackRate: value });
                  setPlayerRate(value);
                }}
              />
              <span className="w-12 text-right text-xs tabular-nums text-[var(--text-muted)]">
                {playbackRate.toFixed(2)}×
              </span>
            </div>
          </SettingRow>
        </SettingsSection>

        <SettingsSection
          icon={SlidersHorizontal}
          title="Audio & equalizer"
          description="A real five-band equalizer applied to the Web Audio output chain."
        >
          <SettingRow
            label="Enable equalizer"
            description="When off, the equalizer runs flat without changing your audio."
          >
            <Toggle
              checked={eqEnabled}
              onChange={(checked) => update({ eqEnabled: checked })}
              label="Enable equalizer"
            />
          </SettingRow>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/35 p-4">
            <div className="mb-4 flex flex-wrap gap-2">
              {Object.keys(EQ_PRESETS).map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => applyEqPreset(name)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors",
                    eqPreset === name
                      ? "bg-[var(--accent)] text-[#090909]"
                      : "bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]",
                  )}
                >
                  {name}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-5 gap-3">
              {EQ_FREQUENCIES.map((frequency, index) => {
                const value = eqBands[index] ?? 0;
                return (
                  <div key={frequency} className="flex flex-col items-center gap-2">
                    <span className="text-[10px] tabular-nums text-[var(--text-faint)]">
                      {value > 0 ? "+" : ""}
                      {value.toFixed(1)} dB
                    </span>
                    <div className="flex h-28 items-center">
                      <input
                        type="range"
                        aria-label={`${frequency} Hz gain`}
                        min={-12}
                        max={12}
                        step={0.5}
                        value={value}
                        onChange={(event) =>
                          setEqBand(index, Number(event.target.value))
                        }
                        className="h-24 w-28 -rotate-90 accent-[var(--accent)]"
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                      {frequency >= 1000 ? `${frequency / 1000}k` : frequency} Hz
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-[11px] text-[var(--text-faint)]">
              Adjusting a band switches the preset to Custom. Changes are
              applied to the live audio output immediately.
            </p>
          </div>
        </SettingsSection>

        <SettingsSection
          icon={AudioWaveform}
          title="Visualization"
          description="Choose how Now Playing reacts to the audio signal."
        >
          <SettingRow
            label="Visualizer style"
            description="Bars, mirrored spectrum, or a time-domain waveform."
          >
            <Segmented
              value={visualizerStyle}
              onChange={(value) =>
                update({ visualizerStyle: value as VisualizerStyle })
              }
              options={[
                { value: "bars", label: "Bars" },
                { value: "mirror", label: "Mirror" },
                { value: "wave", label: "Wave" },
              ]}
            />
          </SettingRow>
          <SettingRow
            label="Sensitivity"
            description="Scale the visual response to the audio signal."
          >
            <div className="flex w-52 items-center gap-3">
              <Range
                aria-label="Visualizer sensitivity"
                min={0.5}
                max={2}
                step={0.05}
                value={visualizerSensitivity}
                progress={((visualizerSensitivity - 0.5) / 1.5) * 100}
                onChange={(event) =>
                  update({ visualizerSensitivity: Number(event.target.value) })
                }
              />
              <span className="w-10 text-right text-xs tabular-nums text-[var(--text-muted)]">
                {visualizerSensitivity.toFixed(2)}×
              </span>
            </div>
          </SettingRow>
        </SettingsSection>

        <SettingsSection
          icon={Library}
          title="Library management"
          description="Your collection at a glance."
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Tracks" value={tracks.length.toLocaleString()} />
            <Stat label="Playlists" value={playlists.length.toLocaleString()} />
            <Stat
              label="Listening time"
              value={formatLongDuration(getTotalDuration(tracks))}
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => openImport()}>
              <Upload size={15} />
              Import music
            </Button>
            <Button variant="secondary" onClick={handleExport}>
              <Download size={15} />
              Export library
            </Button>
            <input
              ref={restoreInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void handleRestore(file);
                event.target.value = "";
              }}
            />
            <Button
              variant="secondary"
              disabled={backupBusy}
              onClick={() => restoreInputRef.current?.click()}
            >
              <DatabaseBackup size={15} />
              {backupBusy ? "Restoring…" : "Restore backup"}
            </Button>
            <Button variant="danger" onClick={() => setClearOpen(true)}>
              <Trash2 size={15} />
              Clear library
            </Button>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-[var(--text-faint)]">
            Library backups include track metadata, playlists, and preferences.
            Audio files stay in IndexedDB and are not embedded in the JSON
            backup.
          </p>
        </SettingsSection>

        <SettingsSection
          icon={HardDrive}
          title="Storage"
          description="Audio files and artwork are stored locally in IndexedDB."
        >
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/35 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[var(--text)]">
                  {storage?.supported
                    ? `${formatBytes(storage.usage)} used`
                    : "Storage estimate unavailable"}
                </p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {storage?.supported
                    ? `${formatBytes(storage.quota)} available to this browser`
                    : "This browser does not expose a storage estimate."}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => void refreshStorage()}>
                <RefreshCw size={13} />
                Refresh
              </Button>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-[var(--surface-3)]">
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-500",
                  usagePercent > 80 ? "bg-[var(--danger)]" : "bg-[var(--accent)]",
                )}
                style={{ width: `${Math.max(1, usagePercent)}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[10px] text-[var(--text-faint)]">
              <span>{usagePercent.toFixed(1)}% of quota</span>
              <span>
                {storage?.persisted ? "Persistent storage enabled" : "Best-effort storage"}
              </span>
            </div>
            {usagePercent > 80 ? (
              <p className="mt-3 rounded-lg bg-[rgba(227,107,107,0.08)] px-3 py-2 text-[11px] leading-5 text-[var(--danger)]">
                Storage is nearly full. Delete tracks you no longer need or
                export a metadata backup before clearing space.
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  const persisted = await requestPersistentStorage();
                  toast(
                    persisted
                      ? "Persistent storage enabled"
                      : "The browser declined persistent storage",
                    persisted ? "success" : "default",
                  );
                  await refreshStorage();
                }}
              >
                <ShieldCheck size={14} />
                Request persistent storage
              </Button>
            </div>
          </div>
        </SettingsSection>

        <SettingsSection
          icon={Keyboard}
          title="Keyboard shortcuts"
          description="Work faster without leaving the music."
        >
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              ["Play / pause", "Space"],
              ["Seek forward", "→"],
              ["Seek backward", "←"],
              ["Next track", "Shift + →"],
              ["Previous track", "Shift + ←"],
              ["Mute / unmute", "M"],
              ["Open search", "Ctrl / ⌘ + K"],
            ].map(([label, keys]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/35 px-3 py-2.5"
              >
                <span className="text-xs text-[var(--text-muted)]">{label}</span>
                <kbd className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 font-mono text-[10px] text-[var(--text)]">
                  {keys}
                </kbd>
              </div>
            ))}
          </div>
        </SettingsSection>

        <SettingsSection
          icon={Plug}
          title="Connected accounts"
          description="External music services are optional and separate from your local library."
        >
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/35 p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-[var(--text)]">
                Music service integrations
              </p>
              <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">
                Connect Spotify or review the status of other providers.
                External content never changes how local playback works.
              </p>
            </div>
            <Link href="/integrations">
              <Button variant="secondary">
                <Plug size={15} />
                Manage integrations
              </Button>
            </Link>
          </div>
        </SettingsSection>

        <SettingsSection
          icon={Info}
          title="About NOIR"
          description="A private, local-first music library."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <InfoRow label="Application" value="NOIR" />
            <InfoRow label="Version" value="0.1.0" />
            <InfoRow label="Framework" value="Next.js 16 · React 19" />
            <InfoRow label="Storage" value="IndexedDB via Dexie" />
            <InfoRow label="Audio" value="HTMLAudioElement + Web Audio API" />
            <InfoRow label="Privacy" value="Local-first · no telemetry" />
          </div>
        </SettingsSection>
      </div>

      <ConfirmDialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        title="Clear your entire library?"
        description="All imported tracks, playlists, artwork, and play history will be removed from this browser."
        confirmLabel="Clear library"
        onConfirm={async () => {
          await clearLibrary();
          await clearPlaylists();
          toast("Library cleared");
          await refreshStorage();
        }}
      />
    </div>
  );
}

function SettingsSection({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof Palette;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="surface rounded-2xl p-5 sm:p-6">
      <div className="mb-5 flex items-start gap-3.5">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <Icon size={18} strokeWidth={1.7} />
        </div>
        <div>
          <h2 className="text-base font-semibold text-[var(--text)]">{title}</h2>
          <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">
            {description}
          </p>
        </div>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function SettingRow({
  label,
  description,
  children,
}: {
  label: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-3 border-b border-[var(--border)] pb-4 last:border-b-0 last:pb-0 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-[var(--text)]">{label}</p>
        <p className="mt-1 max-w-xl text-[11px] leading-5 text-[var(--text-muted)]">
          {description}
        </p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  options: Array<{
    value: T;
    label: string;
    icon?: typeof Sun;
  }>;
}) {
  return (
    <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1">
      {options.map((option) => {
        const Icon = option.icon;
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[11px] font-semibold transition-colors",
              active
                ? "bg-[var(--surface)] text-[var(--text)] shadow-sm"
                : "text-[var(--text-faint)] hover:text-[var(--text-muted)]",
            )}
          >
            {Icon ? <Icon size={13} /> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-11 rounded-full transition-colors",
        checked ? "bg-[var(--accent)]" : "bg-[var(--surface-3)]",
      )}
    >
      <span
        className={cn(
          "absolute top-1 grid h-4 w-4 place-items-center rounded-full bg-white text-[#090909] transition-transform",
          checked ? "translate-x-6" : "translate-x-1",
        )}
      >
        {checked ? <Check size={10} strokeWidth={3} /> : null}
      </span>
    </button>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/35 px-4 py-3">
      <p className="font-display text-2xl leading-none text-[var(--text)]">
        {value}
      </p>
      <p className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-faint)]">
        {label}
      </p>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/35 px-3 py-2.5">
      <span className="text-[11px] text-[var(--text-muted)]">{label}</span>
      <span className="text-right text-[11px] font-semibold text-[var(--text)]">
        {value}
      </span>
    </div>
  );
}
