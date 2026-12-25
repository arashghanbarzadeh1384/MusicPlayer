"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { mobileNavigation } from "@/lib/config/navigation";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {mobileNavigation.map((item) => {
        const active =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors",
              active ? "text-[var(--accent)]" : "text-[var(--text-faint)]",
            )}
          >
            <Icon size={19} strokeWidth={active ? 2.2 : 1.7} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
