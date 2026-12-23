"use client";

import { PageError } from "@/components/page-error";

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
