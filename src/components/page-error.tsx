import { CircleAlert, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/design-system/ui/button";

export function PageError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="grid flex-1 place-items-center py-6">
      <div className="grid max-w-md justify-items-center gap-2 text-center">
        <CircleAlert aria-hidden="true" className="size-8 text-up" />
        <h1>Something went wrong</h1>
        <p className="text-muted">
          We couldn&apos;t show this page. Please try again.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="primary" onClick={onRetry}>
            <RefreshCw aria-hidden="true" className="size-5" />
            Try again
          </Button>
          <Link
            href="/overview"
            className={buttonVariants({ variant: "link" })}
          >
            Go to Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
