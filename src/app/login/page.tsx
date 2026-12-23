import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { LoginShowcase } from "@/components/auth/LoginShowcase";
import { SignedOutNotice } from "@/components/auth/SignedOutNotice";
import { BrandMark } from "@/components/layout/BrandMark";

export const metadata: Metadata = { title: "Sign in" };

/*
 * Demo sign-in, outside the console shell (no navigation). Layout follows the owner's
 * reference: illustrated panel left, sign-in card right; colours, type, radii and flat
 * surfaces come from DESIGN.md. Below 1024px the panel shrinks to a headline band above
 * the form. The proxy (src/proxy.ts) sends signed-in visitors straight to the console.
 */
export default function LoginPage() {
  return (
    <main id="main-content" tabIndex={-1} className="flex min-h-dvh items-stretch justify-center bg-surface-subtle focus:outline-none lg:items-center lg:p-6">
      <div className="grid w-full max-w-[90rem] grid-rows-[auto_1fr] overflow-hidden bg-surface lg:grid-rows-1 lg:min-h-[min(56rem,calc(100dvh-3rem))] lg:grid-cols-2 lg:rounded-card lg:border lg:border-border lg:shadow-card">
        <LoginShowcase />

        <div className="flex min-w-0 flex-col gap-8 px-4 py-8 sm:px-8 lg:px-12 lg:py-10">
          <div className="flex items-center gap-3">
            <BrandMark />
            <span className="min-w-0">
              <span className="block text-card text-on-surface">ProdMon OS</span>
              <span className="block text-caption text-on-surface-secondary">Supervisor Console</span>
            </span>
          </div>

          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6">
            <div className="flex flex-col gap-1">
              <h1 className="text-page-title text-on-surface">Sign in</h1>
              <p className="text-body text-on-surface-secondary">Shift Supervisor access to plant KPIs, machines, work orders and alerts.</p>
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

          <footer className="flex flex-col gap-1 text-caption text-on-surface-secondary sm:flex-row sm:justify-between sm:gap-4">
            <p>© 2026 ProdMon OS · fictional demo data</p>
            <p>Demo sign-in only — not real authentication</p>
          </footer>
        </div>
      </div>
    </main>
  );
}
