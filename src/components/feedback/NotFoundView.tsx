import { EmptyState } from "@/components/feedback/states";
import { ButtonLink } from "@/components/ui/Button";
import { routes } from "@/lib/routes";

// Shown for unknown routes and for record IDs that do not exist in the demo dataset.
// Rendered by app/(console)/not-found.tsx (inside the console shell) and app/not-found.tsx.
export function NotFoundView() {
  return (
    <section aria-labelledby="not-found-title" className="mx-auto flex w-full max-w-[100rem] flex-col gap-4 px-4 py-6 md:px-6 xl:px-8 xl:py-8">
      <h1 id="not-found-title" className="text-page-title">
        Page or record not found
      </h1>
      <EmptyState
        icon="search"
        title="Nothing to show at this address"
        description="The address may be mistyped, or the record does not exist in this demo dataset."
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <ButtonLink href={routes.dashboard} variant="primary">
              Go to Dashboard
            </ButtonLink>
            <ButtonLink href={routes.workOrders}>View all work orders</ButtonLink>
          </div>
        }
      />
    </section>
  );
}
