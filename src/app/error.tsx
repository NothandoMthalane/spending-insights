"use client";

import { PageError } from "@/components/page-error";

// Catches crashes outside the (app) group, such as sign-in, and in the (app)
// layout itself, so it has no menu. Errors in the root layout go to Next's
// global error.
export default function ErrorPage({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <main className="flex min-h-dvh flex-col px-4">
      <PageError onRetry={retry} />
    </main>
  );
}
