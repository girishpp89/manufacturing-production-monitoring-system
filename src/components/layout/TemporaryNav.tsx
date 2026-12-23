"use client";

// Phase 1 placeholder navigation so every route shell is reachable and testable.
// Replaced by the Sidebar / CompactRail / BottomNavigation shell in Phase 3.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { isNavItemActive, primaryNav } from "@/lib/routes";

function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {primaryNav.map((item) => {
        const active = pathname !== null && isNavItemActive(item, pathname);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-btn px-3 text-label ${
                active ? "bg-primary text-on-primary" : "text-on-surface hover:bg-surface-subtle"
              }`}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ActiveNavLinks() {
  return <NavLinks pathname={usePathname()} />;
}

export function TemporaryNav() {
  return (
    <header className="border-b border-border bg-surface">
      <nav aria-label="Primary" className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-2">
        <span className="text-card">ProdMon OS</span>
        {/* usePathname can suspend for work-order IDs not prerendered at build time. */}
        <Suspense fallback={<NavLinks pathname={null} />}>
          <ActiveNavLinks />
        </Suspense>
      </nav>
    </header>
  );
}
