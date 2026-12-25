export async function computeFileHash(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  if (
    typeof crypto !== "undefined" &&
    crypto.subtle &&
    typeof crypto.subtle.digest === "function"
  ) {
    const digest = await crypto.subtle.digest("SHA-256", buffer);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }

  const bytes = new Uint8Array(buffer);
  let hash = 0x811c9dc5;
  for (let index = 0; index < bytes.length; index += 1) {
    hash ^= bytes[index];
    hash = Math.imul(hash, 0x01000193);
  }
  return `fnv1a-${(hash >>> 0).toString(16)}-${blob.size}`;
}

export function findDuplicateTrackId(
  hash: string,
  existingHashes: ReadonlySet<string>,
): boolean {
  return existingHashes.has(hash);
}
