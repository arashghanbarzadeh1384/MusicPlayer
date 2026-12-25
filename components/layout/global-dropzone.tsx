"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { UploadCloud } from "lucide-react";
import { useUIStore } from "@/lib/ui/ui-store";

function hasFiles(event: DragEvent): boolean {
  return Array.from(event.dataTransfer?.types ?? []).includes("Files");
}

export function GlobalDropzone() {
  const [active, setActive] = useState(false);
  const depth = useRef(0);
  const openImport = useUIStore((state) => state.openImport);

  useEffect(() => {
    const onDragEnter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth.current += 1;
      setActive(true);
    };
    const onDragOver = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
    };
    const onDragLeave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setActive(false);
    };
    const onDrop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth.current = 0;
      setActive(false);
      const files = Array.from(event.dataTransfer?.files ?? []);
      if (files.length > 0) openImport(files);
    };

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [openImport]);

  return (
    <AnimatePresence>
      {active ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-none fixed inset-0 z-[95] grid place-items-center bg-black/70 p-6 backdrop-blur-md"
        >
          <div className="flex flex-col items-center rounded-3xl border border-dashed border-[var(--accent)] bg-[var(--surface)]/95 px-12 py-10 text-center shadow-[var(--shadow-soft)]">
            <UploadCloud size={34} className="text-[var(--accent)]" />
            <p className="mt-4 font-display text-3xl text-[var(--text)]">
              Drop to import
            </p>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              MP3, WAV, FLAC, M4A, AAC, OGG, and OPUS
            </p>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
