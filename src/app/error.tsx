"use client";

import { PageError } from "@/components/page-error";
import { AppLayout } from "@/layouts/app-layout/app-layout";

// Sits above the (app) layout, so a crash there is caught too; that's why it
// adds the menu itself. Errors in the root layout go to Next's global error.
export default function ErrorPage({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <AppLayout>
      <PageError onRetry={retry} />
    </AppLayout>
  );
}
