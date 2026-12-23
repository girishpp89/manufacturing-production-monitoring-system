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
              className={`inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                active ? "bg-primary text-white" : "text-on-background hover:bg-slate-100"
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
    <header className="border-b border-slate-200 bg-white">
      <nav aria-label="Primary" className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-2">
        <span className="text-base font-semibold">ProdMon OS</span>
        {/* usePathname can suspend for work-order IDs not prerendered at build time. */}
        <Suspense fallback={<NavLinks pathname={null} />}>
          <ActiveNavLinks />
        </Suspense>
      </nav>
    </header>
  );
}
