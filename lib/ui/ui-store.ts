"use client";

import { create } from "zustand";
import type { ImportProgress, ImportSummary } from "@/lib/types";
import { createId } from "@/lib/utils";

export type ToastTone = "default" | "success" | "error";

export interface Toast {
  id: string;
  message: string;
  tone: ToastTone;
}

interface UIState {
  importOpen: boolean;
  pendingFiles: File[];
  importProgress: ImportProgress[];
  importSummary: ImportSummary | null;
  editTrackId: string | null;
  toasts: Toast[];
  openImport: (files?: File[]) => void;
  closeImport: () => void;
  setImportProgress: (
    updater:
      | ImportProgress[]
      | ((current: ImportProgress[]) => ImportProgress[]),
  ) => void;
  setImportSummary: (summary: ImportSummary | null) => void;
  openEditTrack: (trackId: string) => void;
  closeEditTrack: () => void;
  toast: (message: string, tone?: ToastTone) => void;
  dismissToast: (id: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  importOpen: false,
  pendingFiles: [],
  importProgress: [],
  importSummary: null,
  editTrackId: null,
  toasts: [],

  openImport: (files = []) =>
    set({
      importOpen: true,
      pendingFiles: files,
      importProgress: [],
      importSummary: null,
    }),

  closeImport: () =>
    set({ importOpen: false, pendingFiles: [], importProgress: [] }),

  setImportProgress: (updater) =>
    set((state) => ({
      importProgress:
        typeof updater === "function" ? updater(state.importProgress) : updater,
    })),

  setImportSummary: (summary) => set({ importSummary: summary }),

  openEditTrack: (trackId) => set({ editTrackId: trackId }),
  closeEditTrack: () => set({ editTrackId: null }),

  toast: (message, tone = "default") =>
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { id: createId("toast"), message, tone }],
    })),

  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    })),
}));
