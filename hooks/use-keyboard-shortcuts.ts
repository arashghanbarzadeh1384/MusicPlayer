"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePlayerStore } from "@/lib/player/player-store";
import { useSettingsStore } from "@/lib/settings/settings-store";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest(
      "input, textarea, select, button, a, [contenteditable='true'], [role='dialog']",
    ),
  );
}

export function useKeyboardShortcuts(): void {
  const router = useRouter();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const modifier = event.metaKey || event.ctrlKey;
      if (modifier && event.key.toLowerCase() === "k") {
        event.preventDefault();
        router.push("/search");
        return;
      }
      if (modifier || event.altKey) return;
      if (isEditableTarget(event.target)) return;
      if (document.querySelector("[role='dialog']")) return;

      const player = usePlayerStore.getState();
      const seekStep = useSettingsStore.getState().seekStep;

      if (event.code === "Space") {
        event.preventDefault();
        void player.togglePlay();
        return;
      }
      if (event.key === "ArrowRight" && event.shiftKey) {
        event.preventDefault();
        void player.next();
        return;
      }
      if (event.key === "ArrowLeft" && event.shiftKey) {
        event.preventDefault();
        void player.previous();
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        player.seek(player.currentTime + seekStep);
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        player.seek(player.currentTime - seekStep);
        return;
      }
      if (event.key.toLowerCase() === "m") {
        event.preventDefault();
        player.toggleMute();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [router]);
}
