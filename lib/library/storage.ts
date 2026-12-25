import type { StorageEstimate } from "@/lib/types";

export async function getStorageEstimate(): Promise<StorageEstimate> {
  if (
    typeof navigator === "undefined" ||
    !navigator.storage ||
    typeof navigator.storage.estimate !== "function"
  ) {
    return { usage: 0, quota: 0, persisted: false, supported: false };
  }
  const estimate = await navigator.storage.estimate();
  let persisted = false;
  if (typeof navigator.storage.persisted === "function") {
    persisted = await navigator.storage.persisted();
  }
  return {
    usage: estimate.usage ?? 0,
    quota: estimate.quota ?? 0,
    persisted,
    supported: true,
  };
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (
    typeof navigator === "undefined" ||
    !navigator.storage ||
    typeof navigator.storage.persist !== "function"
  ) {
    return false;
  }
  return navigator.storage.persist();
}
