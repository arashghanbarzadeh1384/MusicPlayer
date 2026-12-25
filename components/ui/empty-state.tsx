import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "surface flex flex-col items-center justify-center rounded-2xl text-center",
        compact ? "px-6 py-10" : "px-8 py-20",
        className,
      )}
    >
      <div className="mb-5 grid h-14 w-14 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface-2)] text-[var(--accent)]">
        <Icon size={24} strokeWidth={1.5} />
      </div>
      <h3 className="font-display text-2xl text-[var(--text)]">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-[var(--text-muted)]">
        {description}
      </p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
