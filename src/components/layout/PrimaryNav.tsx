"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { useGlobalFilters } from "@/hooks/useGlobalFilters";
import { cx } from "@/lib/cx";
import { DEFAULT_FILTERS, hrefWithGlobalFilters, type GlobalFilters } from "@/lib/filters";
import { isNavItemActive, primaryNav, routes } from "@/lib/routes";
import { useAppData } from "@/context/AppDataProvider";
import { countUnacknowledgedAlerts } from "@/utils/alerts";
import { BrandMark } from "./BrandMark";

/*
 * One navigation landmark, restyled by CSS per breakpoint (no duplicated menus):
 *   <768px      fixed 64px bottom bar, full labels, safe-area padding
 *   768–1279px  fixed 72px left rail, short labels ("Dash", "Orders")
 *   ≥1280px     fixed 240px sidebar with brand and supervisor footer
 * Links carry the global filters so context is kept between modules.
 */

const navIcons: Record<string, IconName> = {
  [routes.dashboard]: "dashboard",
  [routes.machines]: "precisionManufacturing",
  [routes.workOrders]: "assignment",
  [routes.alerts]: "notifications",
};

interface NavViewProps {
  pathname: string | null;
  filters: GlobalFilters;
  /** Unacknowledged alerts in the current global scope; null while the URL is not yet read. */
  alertCount: number | null;
}

function NavView({ pathname, filters, alertCount }: NavViewProps) {
  return (
    <nav
      aria-label="Primary"
      className={cx(
        "fixed inset-x-0 bottom-0 z-30 bg-surface pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_0_var(--color-border)]",
        "md:inset-x-auto md:top-0 md:left-0 md:flex md:h-dvh md:w-rail md:flex-col md:border-r md:border-border md:pb-0 md:shadow-none",
        "xl:w-sidebar",
      )}
    >
      <div className="hidden items-center gap-3 border-b border-border px-4 py-5 md:flex md:justify-center xl:justify-start xl:px-6">
        <BrandMark />
        <span className="hidden min-w-0 xl:block">
          <span className="block text-card text-on-surface">ProdMon OS</span>
          <span className="block text-caption text-on-surface-secondary">Supervisor Console</span>
        </span>
      </div>

      <ul className="grid h-bottom-nav grid-cols-4 md:flex md:h-auto md:flex-col md:gap-1 md:p-1.5 xl:p-3">
        {primaryNav.map((item) => {
          const active = pathname !== null && isNavItemActive(item, pathname);
          const showCount = item.href === routes.alerts && alertCount !== null && alertCount > 0;
          const name = showCount ? `${item.label}, ${alertCount} unacknowledged` : item.label;
          return (
            <li key={item.href} className="min-w-0">
              <Link
                href={hrefWithGlobalFilters(item.href, filters)}
                aria-current={active ? "page" : undefined}
                aria-label={name}
                className={cx(
                  "relative flex h-full min-h-11 flex-col items-center justify-center gap-0.5 rounded-btn px-1 text-caption transition-colors",
                  "md:min-h-14 md:px-0 md:py-2",
                  "xl:min-h-11 xl:flex-row xl:justify-start xl:gap-3 xl:px-3 xl:text-label",
                  active
                    ? "text-primary md:bg-primary md:text-on-primary"
                    : "text-on-surface-secondary hover:bg-surface-subtle hover:text-on-surface",
                )}
              >
                <span className="relative">
                  <Icon name={navIcons[item.href] ?? "dashboard"} size={24} />
                  {showCount ? (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1.5 -right-2.5 inline-flex min-w-[1.125rem] items-center justify-center rounded-full bg-critical px-1 text-[0.6875rem] leading-[1.125rem] font-semibold text-white tabular xl:hidden"
                    >
                      {alertCount}
                    </span>
                  ) : null}
                </span>
                <span className="max-w-full truncate md:hidden xl:inline">{item.label}</span>
                <span className="hidden max-w-full truncate md:inline xl:hidden">{item.shortLabel}</span>
                {showCount ? (
                  <span
                    aria-hidden="true"
                    className="ml-auto hidden min-w-6 items-center justify-center rounded-full border border-critical-border bg-critical-bg px-1.5 text-caption font-semibold text-critical tabular xl:inline-flex"
                  >
                    {alertCount}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Static role statement from the approved sidebar. Not a control: there is no sign-in. */}
      <div className="mt-auto hidden border-t border-border md:block">
        <div className="hidden bg-surface-subtle px-4 py-4 xl:block">
          <p className="text-label text-on-surface">Shift Supervisor</p>
          <p className="text-caption text-on-surface-secondary">Monitor · Update Orders · Ack Alerts</p>
        </div>
        <p className="flex justify-center py-4 text-on-surface-secondary xl:hidden">
          <Icon name="manageAccounts" size={24} />
          <span className="sr-only">Signed in as the demo shift supervisor (no authentication)</span>
        </p>
      </div>
    </nav>
  );
}

function LiveNav() {
  const pathname = usePathname();
  const { filters } = useGlobalFilters();
  const { dataset } = useAppData();
  return <NavView pathname={pathname} filters={filters} alertCount={countUnacknowledgedAlerts(dataset.alerts, filters)} />;
}

export function PrimaryNav() {
  // The static shell renders plain links; the live version adds the active page,
  // filter-preserving hrefs and the alert count once the URL is read in the browser.
  return (
    <Suspense fallback={<NavView pathname={null} filters={DEFAULT_FILTERS} alertCount={null} />}>
      <LiveNav />
    </Suspense>
  );
}
