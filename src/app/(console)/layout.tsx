import { SessionGuard } from "@/components/auth/SessionGuard";
import { StorageNotice } from "@/components/feedback/StorageNotice";
import { PrimaryNav } from "@/components/layout/PrimaryNav";
import { TourProvider } from "@/components/onboarding/TourProvider";

// Shell for the signed-in console (Dashboard, Machines, Work Orders, Alerts). The route group
// "(console)" doesn't change any URL; it only keeps this navigation off the login page.
export default function ConsoleLayout({ children }: LayoutProps<"/">) {
  return (
    // TourProvider: first-run welcome + guided tour, replayed from the header's Help button.
    <TourProvider>
      <SessionGuard />
      <PrimaryNav />
      {/* Offset for the fixed navigation: bottom bar (<768px), rail (768–1279px), sidebar (≥1280px). */}
      <main
        id="main-content"
        tabIndex={-1}
        className="min-h-dvh min-w-0 pb-[calc(var(--spacing-bottom-nav)+env(safe-area-inset-bottom))] focus:outline-none md:pb-0 md:pl-rail xl:pl-sidebar"
      >
        <StorageNotice />
        {/* Pages render skeletons until client data loads; without JavaScript, say why. */}
        <noscript>
          <p className="border-b border-warning-border bg-warning-bg px-4 py-2 text-body text-on-surface md:px-6 xl:px-8">
            ProdMon OS needs JavaScript to load the demo data, filters and actions. Turn on JavaScript and reload the page.
          </p>
        </noscript>
        {children}
      </main>
    </TourProvider>
  );
}
