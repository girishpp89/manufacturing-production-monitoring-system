// Single source for route paths and primary navigation labels (IA: Dashboard / Machines /
// Work Orders / Alerts). Screens and navigation components must import from here instead of
// hardcoding paths.

export const routes = {
  dashboard: "/",
  machines: "/machines",
  workOrders: "/work-orders",
  workOrder: (id: string) => `/work-orders/${encodeURIComponent(id)}`,
  alerts: "/alerts",
} as const;

export interface NavItem {
  href: string;
  /** Full label: used in the sidebar, bottom navigation and as the accessible name. */
  label: string;
  /** Short label for the 72px tablet rail, as in the approved tablet frames. */
  shortLabel: string;
}

export const primaryNav: readonly NavItem[] = [
  { href: routes.dashboard, label: "Dashboard", shortLabel: "Dash" },
  { href: routes.machines, label: "Machines", shortLabel: "Machines" },
  { href: routes.workOrders, label: "Work Orders", shortLabel: "Orders" },
  { href: routes.alerts, label: "Alerts", shortLabel: "Alerts" },
];

/** True when `pathname` belongs to the nav item (exact for "/", prefix match otherwise). */
export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.href === "/") return pathname === "/";
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
