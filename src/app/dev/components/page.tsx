import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ComponentReview } from "./ComponentReview";

// Development-only visual review of the component library (Phase 2 QA).
// Not linked from navigation and returns 404 in production builds.
export const metadata: Metadata = { title: "Component review (dev only)", robots: { index: false } };

export default function ComponentReviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <ComponentReview />;
}
