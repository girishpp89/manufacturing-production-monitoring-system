"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, Suspense, useCallback, useContext, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useAppData } from "@/context/AppDataProvider";
import { getOnboardingSnapshot, markOnboarding, subscribeOnboarding, TOUR_STEPS } from "@/lib/onboarding";
import { routes } from "@/lib/routes";
import { TourCard } from "./TourCard";
import { WelcomeDialog } from "./WelcomeDialog";

/*
 * First-run walkthrough for the console. On the first visit to the Dashboard in this browser a
 * welcome dialog offers a short guided tour; the Help button in the page header replays it.
 * The tour runs on the Dashboard only (that is where the steps point). Help on another page
 * navigates there first, keeping the global filters. Orientation only: nothing here changes
 * data, filters or alert state.
 */

interface TourContextValue {
  /** Start the tour at step 1. `dashboardHref` is used when the current page isn't the Dashboard. */
  start: (dashboardHref: string) => void;
}

const TourContext = createContext<TourContextValue | null>(null);

/** Null outside the provider (e.g. component tests that render a header on its own). */
export function useTour(): TourContextValue | null {
  return useContext(TourContext);
}

// Server render: treat onboarding as seen, so the welcome never flashes before hydration.
const getServerSnapshot = () => "done" as const;

/** Visible element for focus after the tour, when the opener is gone (e.g. the welcome dialog). */
function returnFocus(opener: HTMLElement | null) {
  const helpButtons = [...document.querySelectorAll<HTMLElement>('[data-tour="help"]')];
  const help = helpButtons.find((element) => element.getClientRects().length > 0) ?? helpButtons[0] ?? null;
  for (const candidate of [opener, help, document.getElementById("main-content")]) {
    // Skip an opener inside a dialog that has since closed (the welcome's Start tour button).
    if (!candidate?.isConnected || candidate.closest("dialog:not([open])")) continue;
    candidate.focus();
    if (document.activeElement === candidate) return;
  }
}

interface OverlayProps {
  step: number | null;
  setStep: (step: number | null) => void;
  finish: () => void;
}

function TourOverlay({ step, setStep, finish }: OverlayProps) {
  const pathname = usePathname();
  const { hydrated } = useAppData();
  const seen = useSyncExternalStore(subscribeOnboarding, getOnboardingSnapshot, getServerSnapshot);
  const onDashboard = pathname === routes.dashboard;
  const current = step === null ? undefined : TOUR_STEPS[step];

  return (
    <>
      <WelcomeDialog
        open={onDashboard && hydrated && seen === null && step === null}
        onStart={() => setStep(0)}
        onDismiss={() => markOnboarding("dismissed")}
      />
      {onDashboard && step !== null && current ? (
        <TourCard
          step={current}
          index={step}
          total={TOUR_STEPS.length}
          onBack={() => setStep(Math.max(0, step - 1))}
          onNext={() => (step >= TOUR_STEPS.length - 1 ? finish() : setStep(step + 1))}
          onSkip={finish}
        />
      ) : null}
    </>
  );
}

export function TourProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [step, setStep] = useState<number | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const start = useCallback(
    (dashboardHref: string) => {
      const active = document.activeElement;
      opener.current = active instanceof HTMLElement && active !== document.body ? active : null;
      setStep(0);
      if (window.location.pathname !== routes.dashboard) router.push(dashboardHref);
    },
    [router],
  );

  const finish = useCallback(() => {
    markOnboarding("done");
    setStep(null);
    // After the tour dialog has left the DOM, so focus isn't trapped inside it.
    requestAnimationFrame(() => {
      returnFocus(opener.current);
      opener.current = null;
    });
  }, []);

  const value = useMemo(() => ({ start }), [start]);

  return (
    <TourContext.Provider value={value}>
      {children}
      {/* usePathname needs a Suspense boundary on dynamic routes (work-order detail). */}
      <Suspense fallback={null}>
        <TourOverlay step={step} setStep={setStep} finish={finish} />
      </Suspense>
    </TourContext.Provider>
  );
}
