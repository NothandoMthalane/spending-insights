"use client";

import { PageError } from "@/components/page-error";

// Shows inside the (app) layout, so the menu stays around the error.
export default function ErrorPage({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return <PageError onRetry={retry} />;
}
