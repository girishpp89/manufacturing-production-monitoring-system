import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { LoginShowcase } from "@/components/auth/LoginShowcase";
import { SignedOutNotice } from "@/components/auth/SignedOutNotice";
import { BrandMark } from "@/components/layout/BrandMark";

export const metadata: Metadata = { title: "Sign in" };

/*
 * Demo sign-in, outside the console shell (no navigation). Layout follows the owner's
 * reference: a minimal panel left, sign-in card right; colours, type, radii and flat surfaces
 * come from DESIGN.md. The whole page fits the window (from 1024px wide the card fills the
 * viewport height; the page only scrolls when the window is shorter than the content).
 * Below 1024px the panel becomes a short headline band above the form.
 * The sign-in panel is a white sheet with large rounded corners that overlaps the teal panel
 * (owner's reference; 32px from 1024px, 24px top corners on smaller screens).
 * The proxy (src/proxy.ts) sends signed-in visitors straight to the console.
 */
export default function LoginPage() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-dvh justify-center bg-surface-subtle focus:outline-none lg:h-dvh lg:min-h-[38rem] lg:items-center lg:p-6"
    >
      <div className="grid w-full max-w-[64rem] grid-rows-[auto_1fr] overflow-hidden bg-on-primary-container lg:h-full lg:max-h-[52rem] lg:grid-cols-[minmax(0,1fr)_minmax(26rem,30rem)] lg:grid-rows-1 lg:rounded-[2rem] lg:shadow-overlay">
        <LoginShowcase />

        <div className="relative -mt-4 flex min-w-0 flex-col gap-6 rounded-t-[1.5rem] bg-surface px-4 py-6 sm:px-8 lg:mt-0 lg:-ml-8 lg:rounded-[2rem] lg:px-12 lg:py-10">
          <div className="flex items-center gap-3">
            <BrandMark />
            <span className="min-w-0">
              <span className="block text-card text-on-surface">ProdMon OS</span>
              <span className="block text-caption text-on-surface-secondary">Supervisor Console</span>
            </span>
          </div>

          <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-5">
            <div className="flex flex-col gap-1">
              <h1 className="text-page-title text-on-surface">Sign in</h1>
              <p className="text-body text-on-surface-secondary">Shift Supervisor console</p>
            </div>
            <Suspense fallback={null}>
              <SignedOutNotice />
            </Suspense>
            <noscript>
              <p className="rounded-btn border border-warning-border bg-warning-bg px-3 py-2.5 text-body text-on-surface">
                ProdMon OS needs JavaScript to sign in. Turn on JavaScript and reload the page.
              </p>
            </noscript>
            <LoginForm />
          </div>

          <footer className="flex flex-col gap-1 text-caption text-on-surface-secondary sm:flex-row sm:flex-wrap sm:justify-between sm:gap-x-4">
            <p>© 2026 ProdMon OS · fictional demo data</p>
            <p>Demo sign-in only — not real authentication</p>
          </footer>
        </div>
      </div>
    </main>
  );
}
