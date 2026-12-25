"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus, Sparkles } from "lucide-react";
import {
  collectionNavigation,
  listeningNavigation,
  primaryNavigation,
  systemNavigation,
} from "@/lib/config/navigation";
import { useUIStore } from "@/lib/ui/ui-store";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar() {
  const pathname = usePathname();
  const openImport = useUIStore((state) => state.openImport);

  return (
    <aside className="sidebar">
      <div className="px-5 pb-4 pt-6">
        <Link href="/" className="block">
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-[2rem] leading-none tracking-[0.08em] text-[var(--text)]">
              NOIR
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          </div>
          <p className="mt-2 text-[9px] font-bold uppercase tracking-[0.24em] text-[var(--text-faint)]">
            Private listening
          </p>
        </Link>
      </div>

      <div className="px-4 pb-4">
        <button
          type="button"
          onClick={() => openImport()}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--text)] text-sm font-bold text-[#090909] transition-all hover:bg-white active:scale-[0.985]"
        >
          <Plus size={16} strokeWidth={2.4} />
          Import music
        </button>
      </div>

      <nav className="hide-scrollbar min-h-0 flex-1 overflow-y-auto px-3 pb-5">
        <NavGroup items={primaryNavigation} pathname={pathname} />
        <NavGroup
          title="Collection"
          items={collectionNavigation}
          pathname={pathname}
        />
        <NavGroup
          title="Listening"
          items={listeningNavigation}
          pathname={pathname}
        />
        <NavGroup title="System" items={systemNavigation} pathname={pathname} />
      </nav>

      <div className="mx-4 mb-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <div className="flex items-center gap-2 text-[var(--accent)]">
          <Sparkles size={14} />
          <span className="text-[10px] font-bold uppercase tracking-[0.14em]">
            Local-first
          </span>
        </div>
        <p className="mt-2 text-[11px] leading-5 text-[var(--text-muted)]">
          Your music stays in this browser. No account required.
        </p>
      </div>
    </aside>
  );
}

function NavGroup({
  title,
  items,
  pathname,
}: {
  title?: string;
  items: typeof primaryNavigation;
  pathname: string;
}) {
  return (
    <div className={cn(title && "mt-5")}>
      {title ? (
        <p className="mb-1.5 px-3 text-[9px] font-bold uppercase tracking-[0.2em] text-[var(--text-faint)]">
          {title}
        </p>
      ) : null}
      <div className="space-y-0.5">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex h-9 items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors",
                active
                  ? "bg-[var(--surface-2)] text-[var(--text)]"
                  : "text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]",
              )}
            >
              {active ? (
                <span className="absolute left-0 h-4 w-[2px] rounded-full bg-[var(--accent)]" />
              ) : null}
              <Icon
                size={16}
                strokeWidth={active ? 2 : 1.7}
                className={active ? "text-[var(--accent)]" : ""}
              />
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
