import type { Track } from "@/lib/types";

export type AudioEngineEvent =
  | { type: "time"; currentTime: number }
  | { type: "duration"; duration: number }
  | { type: "play" }
  | { type: "pause" }
  | { type: "ended" }
  | { type: "loading"; loading: boolean }
  | { type: "error"; message: string };

type AudioContextConstructor = typeof AudioContext;

class AudioEngine {
  private audio: HTMLAudioElement | null = null;
  private context: AudioContext | null = null;
  private source: MediaElementAudioSourceNode | null = null;
  private filters: BiquadFilterNode[] = [];
  private analyser: AnalyserNode | null = null;
  private objectUrl: string | null = null;
  private listeners = new Set<(event: AudioEngineEvent) => void>();
  private pendingEq: { enabled: boolean; bands: number[] } = {
    enabled: false,
    bands: [0, 0, 0, 0, 0],
  };
  private pendingSeek = 0;
  private loadedTrackId: string | null = null;
  private pendingVolume = 1;
  private pendingMuted = false;
  private pendingPlaybackRate = 1;

  subscribe(listener: (event: AudioEngineEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(event: AudioEngineEvent): void {
    for (const listener of this.listeners) listener(event);
  }

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === "undefined") return null;
    if (this.audio) return this.audio;

    const audio = new Audio();
    audio.preload = "metadata";
    audio.volume = this.pendingVolume;
    audio.muted = this.pendingMuted;
    audio.playbackRate = this.pendingPlaybackRate;
    audio.addEventListener("loadedmetadata", () => {
      if (this.pendingSeek > 0) {
        audio.currentTime = Math.min(this.pendingSeek, audio.duration || this.pendingSeek);
        this.pendingSeek = 0;
      }
      this.emit({ type: "duration", duration: audio.duration || 0 });
      this.emit({ type: "time", currentTime: audio.currentTime || 0 });
    });
    audio.addEventListener("timeupdate", () => {
      this.emit({ type: "time", currentTime: audio.currentTime || 0 });
    });
    audio.addEventListener("play", () => this.emit({ type: "play" }));
    audio.addEventListener("pause", () => this.emit({ type: "pause" }));
    audio.addEventListener("ended", () => this.emit({ type: "ended" }));
    audio.addEventListener("waiting", () =>
      this.emit({ type: "loading", loading: true }),
    );
    audio.addEventListener("canplay", () =>
      this.emit({ type: "loading", loading: false }),
    );
    audio.addEventListener("error", () => {
      const code = audio.error?.code;
      const message =
        code === MediaError.MEDIA_ERR_DECODE
          ? "This audio file could not be decoded by your browser."
          : code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED
            ? "This audio format is not supported by your browser."
            : "Playback failed. The audio file may be unavailable.";
      this.emit({ type: "error", message });
    });
    this.audio = audio;
    return audio;
  }

  private ensureGraph(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (this.context) return this.context;
    const audio = this.ensureAudio();
    if (!audio) return null;

    const extendedWindow = window as Window & {
      webkitAudioContext?: AudioContextConstructor;
    };
    const AudioContextClass =
      window.AudioContext || extendedWindow.webkitAudioContext;
    if (!AudioContextClass) return null;

    const context = new AudioContextClass();
    const source = context.createMediaElementSource(audio);
    const frequencies = [60, 230, 910, 3600, 14000];
    const filters = frequencies.map((frequency) => {
      const filter = context.createBiquadFilter();
      filter.type = "peaking";
      filter.frequency.value = frequency;
      filter.Q.value = 1.1;
      filter.gain.value = 0;
      return filter;
    });
    const analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.82;

    let node: AudioNode = source;
    for (const filter of filters) {
      node.connect(filter);
      node = filter;
    }
    node.connect(analyser);
    analyser.connect(context.destination);

    this.context = context;
    this.source = source;
    this.filters = filters;
    this.analyser = analyser;
    this.applyPendingEq();
    return context;
  }

  private applyPendingEq(): void {
    this.filters.forEach((filter, index) => {
      filter.gain.value = this.pendingEq.enabled
        ? (this.pendingEq.bands[index] ?? 0)
        : 0;
    });
  }

  async load(blob: Blob, startAt = 0, trackId?: string): Promise<void> {
    const audio = this.ensureAudio();
    if (!audio) return;
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = URL.createObjectURL(blob);
    this.pendingSeek = startAt;
    audio.src = this.objectUrl;
    audio.load();
    this.loadedTrackId = trackId ?? null;
    this.emit({ type: "loading", loading: true });
  }

  hasSource(): boolean {
    return Boolean(this.audio?.src);
  }

  getLoadedTrackId(): string | null {
    return this.loadedTrackId;
  }

  async play(): Promise<void> {
    const audio = this.ensureAudio();
    if (!audio) return;
    const context = this.ensureGraph();
    if (context?.state === "suspended") await context.resume();
    await audio.play();
  }

  pause(): void {
    this.audio?.pause();
  }

  seek(seconds: number): void {
    if (!this.audio) return;
    const duration = Number.isFinite(this.audio.duration)
      ? this.audio.duration
      : seconds;
    this.audio.currentTime = Math.max(0, Math.min(seconds, duration));
    this.emit({ type: "time", currentTime: this.audio.currentTime });
  }

  setVolume(volume: number): void {
    const next = Math.max(0, Math.min(1, volume));
    this.pendingVolume = next;
    if (this.audio) this.audio.volume = next;
  }

  setMuted(muted: boolean): void {
    this.pendingMuted = muted;
    if (this.audio) this.audio.muted = muted;
  }

  setPlaybackRate(rate: number): void {
    this.pendingPlaybackRate = rate;
    if (this.audio) this.audio.playbackRate = rate;
  }

  setEq(enabled: boolean, bands: number[]): void {
    this.pendingEq = { enabled, bands: [...bands] };
    this.applyPendingEq();
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  getAudioElement(): HTMLAudioElement | null {
    return this.audio;
  }

  dispose(): void {
    this.pause();
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    this.audio?.removeAttribute("src");
    this.audio?.load();
    void this.context?.close();
    this.audio = null;
    this.context = null;
    this.source = null;
    this.filters = [];
    this.analyser = null;
    this.loadedTrackId = null;
  }
}

export const audioEngine = new AudioEngine();

export function isTrackPlayable(track: Pick<Track, "mimeType">): boolean {
  if (typeof document === "undefined") return true;
  const audio = document.createElement("audio");
  return audio.canPlayType(track.mimeType) !== "";
}
