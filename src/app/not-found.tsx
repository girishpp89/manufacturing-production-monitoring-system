import { NotFoundView } from "@/components/feedback/NotFoundView";

// Unmatched URLs render outside the console shell, so this page provides its own <main>.
export default function NotFound() {
  return (
    <main id="main-content" tabIndex={-1} className="min-h-dvh focus:outline-none">
      <NotFoundView />
    </main>
  );
}
