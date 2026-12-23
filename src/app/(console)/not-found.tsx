import { NotFoundView } from "@/components/feedback/NotFoundView";

// notFound() inside the console (e.g. /work-orders/WO-999) keeps the navigation.
export default function ConsoleNotFound() {
  return <NotFoundView />;
}
