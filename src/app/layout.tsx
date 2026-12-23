import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { StorageNotice } from "@/components/feedback/StorageNotice";
import { ToastProvider } from "@/components/feedback/Toast";
import { AppDataProvider } from "@/context/AppDataProvider";
import { PrimaryNav } from "@/components/layout/PrimaryNav";
import "./globals.css";

// next/font downloads these at build time and serves them from this app,
// so the browser never requests fonts from Google at runtime.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ProdMon OS",
    template: "%s · ProdMon OS",
  },
  description: "Production monitoring for supervisors: KPIs, machines, work orders and alerts. Fictional demo data.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0F766E",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${inter.variable} ${jetbrainsMono.variable} antialiased`}>
      <body className="min-h-dvh">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-btn focus:bg-surface focus:px-4 focus:py-2 focus:text-label focus:shadow-overlay"
        >
          Skip to main content
        </a>
        <AppDataProvider>
          <ToastProvider>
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
          </ToastProvider>
        </AppDataProvider>
      </body>
    </html>
  );
}
