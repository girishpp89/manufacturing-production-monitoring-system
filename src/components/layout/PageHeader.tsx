"use client";

import Link from "next/link";
import { Fragment, Suspense, type ReactNode } from "react";
import { LogoutControl } from "@/components/auth/LogoutControl";
import { Icon } from "@/components/ui/Icon";
import { buttonClasses } from "@/components/ui/Button";
import { useGlobalFilters } from "@/hooks/useGlobalFilters";
import { DEFAULT_FILTERS, describeFilters, hrefWithGlobalFilters, type GlobalFilters, type ParsedFilters } from "@/lib/filters";
import { useListHref } from "@/lib/list-memory";
import { routes } from "@/lib/routes";
import { useAppData } from "@/context/AppDataProvider";
import { countUnacknowledgedAlerts } from "@/utils/alerts";
import { BrandMark } from "./BrandMark";
import { GlobalFilterBar, InvalidFilterNotice, MobileFilterSheet } from "./GlobalFilters";

/*
 * Page header from the approved frames, one component for every screen:
 *   ≥1280px  title + subtitle left; Plant / Shift / Date / Reset Filters and bell right
 *   768px+   filters wrap under the title; bell stays top-right
 *   <768px   brand tile (≥360px), short title, filter context line, "Filters" sheet button,
 *            account button (identity + Log out), bell
 * Detail pages pass `back` and `showFilters={false}`.
 */

export interface PageHeaderProps {
  title: string;
  /** Shorter heading for <768px (e.g. "Dashboard" for "Production Dashboard"). */
  shortTitle?: string;
  description?: string;
  showFilters?: boolean;
  /**
   * Back link shown above the title (detail pages). Global filters are kept on the link;
   * with `restoreList`, the list's remembered search/filters/sort/page are restored too.
   */
  back?: { href: string; label: string; restoreList?: boolean };
  /** Extra actions next to the bell (e.g. "Update Status" on work-order detail). */
  actions?: ReactNode;
}

interface LiveState {
  parsed: ParsedFilters;
  setFilters: (next: GlobalFilters) => void;
  resetFilters: () => void;
}

function AlertBell({ filters }: { filters: GlobalFilters | null }) {
  const { dataset } = useAppData();
  const count = filters ? countUnacknowledgedAlerts(dataset.alerts, filters) : null;
  const label =
    count === null ? "Alerts" : count === 0 ? "Alerts, none unacknowledged in this context" : `Alerts, ${count} unacknowledged in this context`;
  return (
    <Link
      href={hrefWithGlobalFilters(routes.alerts, filters ?? DEFAULT_FILTERS)}
      aria-label={label}
      title={label}
      className={buttonClasses("secondary", "md", "relative size-11 shrink-0 px-0")}
    >
      <Icon name={count ? "notificationsActive" : "notifications"} size={22} />
      {count ? (
        <span
          aria-hidden="true"
          className="absolute -top-2 -right-2 inline-flex min-w-5 items-center justify-center rounded-full bg-critical px-1 text-caption font-semibold text-white tabular"
        >
          {count}
        </span>
      ) : null}
    </Link>
  );
}

function BackLink({ back, filters }: { back: NonNullable<PageHeaderProps["back"]>; filters: GlobalFilters }) {
  const remembered = useListHref(back.href, filters);
  return (
    <Link
      href={back.restoreList ? remembered : hrefWithGlobalFilters(back.href, filters)}
      className="mb-1 inline-flex min-h-11 items-center gap-1 rounded-btn text-label text-primary hover:underline md:min-h-10"
    >
      <Icon name="arrowBack" size={18} />
      {back.label}
    </Link>
  );
}

function PageHeaderView({ title, shortTitle, description, showFilters = true, back, actions, live }: PageHeaderProps & { live: LiveState | null }) {
  const filters = live?.parsed.filters ?? null;
  const context = describeFilters(filters ?? DEFAULT_FILTERS, "short");

  return (
    <header className="border-b border-border bg-surface">
      <div
        className={`mx-auto flex w-full max-w-[100rem] items-start gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] md:gap-4 md:px-6 md:py-4 xl:px-8 xl:py-5 ${showFilters ? "pb-1" : "pb-3"}`}
      >
        {/* Detail pages lead with the back link instead of the brand tile on mobile. */}
        {back ? null : <BrandMark className="max-md:size-9 max-[359px]:hidden md:hidden" />}

        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            {back ? <BackLink back={back} filters={filters ?? DEFAULT_FILTERS} /> : null}
            <h1 id="page-title" className="text-section break-words text-on-surface md:text-page-title">
              {shortTitle ? (
                <>
                  <span className="md:hidden">{shortTitle}</span>
                  <span className="hidden md:inline">{title}</span>
                </>
              ) : (
                title
              )}
            </h1>
            {description ? <p className="hidden text-body text-on-surface-secondary md:block">{description}</p> : null}
          </div>

          {showFilters ? (
            <GlobalFilterBar
              className="hidden md:flex"
              filters={filters}
              onChange={(next) => live?.setFilters(next)}
              onReset={() => live?.resetFilters()}
            />
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {actions}
          {showFilters ? <MobileFilterSheet className="md:hidden" filters={filters} onApply={(next) => live?.setFilters(next)} /> : null}
          <LogoutControl trigger="header" className="md:hidden" />
          <AlertBell filters={filters} />
        </div>
      </div>
      {showFilters ? (
        // Phones: the filter context gets its own full-width row under the title and buttons, so
        // it stays on one line from 320px. truncate (never wrap) also avoids a layout shift when
        // Inter replaces the wider fallback font. Segments never break inside ("22 Dec").
        <p className="mx-auto w-full max-w-[100rem] truncate px-4 pb-3 text-caption text-on-surface-secondary md:hidden">
          {context.split(" · ").map((part, index) => (
            <Fragment key={part}>
              {index > 0 ? " · " : ""}
              <span className="whitespace-nowrap">{part}</span>
            </Fragment>
          ))}
        </p>
      ) : null}
      {live && live.parsed.invalid.length > 0 ? (
        <div className="mx-auto w-full max-w-[100rem] px-4 pb-3 md:px-6 xl:px-8">
          <InvalidFilterNotice invalid={live.parsed.invalid} />
        </div>
      ) : null}
    </header>
  );
}

function LivePageHeader(props: PageHeaderProps) {
  const { setFilters, resetFilters, ...parsed } = useGlobalFilters();
  return <PageHeaderView {...props} live={{ parsed, setFilters, resetFilters }} />;
}

export function PageHeader(props: PageHeaderProps) {
  // The static shell (and the moment before hydration) shows the header with disabled
  // filter controls; the live header reads the filters from the URL.
  return (
    <Suspense fallback={<PageHeaderView {...props} live={null} />}>
      <LivePageHeader {...props} />
    </Suspense>
  );
}

