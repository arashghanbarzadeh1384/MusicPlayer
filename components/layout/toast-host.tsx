"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { useUIStore, type Toast } from "@/lib/ui/ui-store";
import { cn } from "@/lib/utils";

export function ToastHost() {
  const toasts = useUIStore((state) => state.toasts);
  return (
    <div className="pointer-events-none fixed bottom-[calc(var(--player-height)+var(--mobile-nav-height)+16px)] right-4 z-[120] flex w-[min(360px,calc(100vw-32px))] flex-col gap-2 min-[901px]:bottom-[calc(var(--player-height)+16px)] min-[901px]:right-6">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useUIStore((state) => state.dismissToast);
  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(toast.id), 3600);
    return () => window.clearTimeout(timer);
  }, [dismiss, toast.id]);

  const Icon =
    toast.tone === "success"
      ? CheckCircle2
      : toast.tone === "error"
        ? XCircle
        : Info;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 20, scale: 0.98 }}
      className="surface pointer-events-auto flex items-center gap-3 rounded-xl px-3.5 py-3 shadow-[var(--shadow-soft)]"
    >
      <Icon
        size={16}
        className={cn(
          toast.tone === "success"
            ? "text-[var(--success)]"
            : toast.tone === "error"
              ? "text-[var(--danger)]"
              : "text-[var(--accent)]",
        )}
      />
      <p className="min-w-0 flex-1 text-xs font-medium leading-5 text-[var(--text)]">
        {toast.message}
      </p>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => dismiss(toast.id)}
        className="text-[var(--text-faint)] hover:text-[var(--text)]"
      >
        <X size={14} />
      </button>
    </motion.div>
  );
}
