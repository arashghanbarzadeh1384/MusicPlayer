const artworkUrls = new Map<string, string>();
const revisions = new Map<string, number>();
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

export function subscribeArtworkCache(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getArtworkRevision(key: string): number {
  return revisions.get(key) ?? 0;
}

export function getCachedArtworkUrl(key: string): string | null {
  return artworkUrls.get(key) ?? null;
}

export async function loadArtworkUrl(
  key: string,
  loader: () => Promise<Blob | undefined>,
): Promise<string | null> {
  const cached = artworkUrls.get(key);
  if (cached) return cached;
  const blob = await loader();
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  artworkUrls.set(key, url);
  return url;
}

export function invalidateArtwork(key: string): void {
  const url = artworkUrls.get(key);
  if (url) {
    URL.revokeObjectURL(url);
    artworkUrls.delete(key);
  }
  revisions.set(key, (revisions.get(key) ?? 0) + 1);
  notify();
}

export function clearArtworkCache(): void {
  for (const url of artworkUrls.values()) URL.revokeObjectURL(url);
  artworkUrls.clear();
  for (const key of revisions.keys()) {
    revisions.set(key, (revisions.get(key) ?? 0) + 1);
  }
  notify();
}
