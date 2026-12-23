import Link from "next/link";
import { routes } from "@/lib/routes";

// Shown for unknown routes and for record IDs that do not exist in the demo dataset.
export default function NotFound() {
  return (
    <section aria-labelledby="not-found-title" className="space-y-3">
      <h1 id="not-found-title" className="text-[28px] font-semibold leading-9">
        Page or record not found
      </h1>
      <p className="text-sm text-slate-600">
        The address may be mistyped, or the record does not exist in this demo dataset.
      </p>
      <ul className="flex flex-wrap gap-4 text-sm font-medium">
        <li>
          <Link className="inline-flex min-h-11 items-center text-primary underline underline-offset-4" href={routes.dashboard}>
            Go to Dashboard
          </Link>
        </li>
        <li>
          <Link className="inline-flex min-h-11 items-center text-primary underline underline-offset-4" href={routes.workOrders}>
            View all work orders
          </Link>
        </li>
      </ul>
    </section>
  );
}
