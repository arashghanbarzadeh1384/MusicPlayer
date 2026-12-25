import { libraryBackupSchema } from "@/lib/validation/schemas";
import type { LibraryBackup } from "@/lib/types";

export function serializeBackup(backup: LibraryBackup): string {
  return JSON.stringify(backup, null, 2);
}

export function parseBackup(text: string): LibraryBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("This file is not valid JSON.");
  }
  const result = libraryBackupSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error("This is not a valid NOIR library backup.");
  }
  return result.data as unknown as LibraryBackup;
}
