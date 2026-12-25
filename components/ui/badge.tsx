import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface BadgeProps {
  children: ReactNode;
  tone?: "default" | "accent" | "success" | "danger" | "outline";
  className?: string;
}

const tones = {
  default: "bg-[var(--surface-2)] text-[var(--text-muted)]",
  accent: "bg-[var(--accent-soft)] text-[var(--accent)]",
  success: "bg-[rgba(127,196,155,0.12)] text-[var(--success)]",
  danger: "bg-[rgba(227,107,107,0.12)] text-[var(--danger)]",
  outline: "border border-[var(--border)] text-[var(--text-muted)]",
};

export function Badge({ children, tone = "default", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
