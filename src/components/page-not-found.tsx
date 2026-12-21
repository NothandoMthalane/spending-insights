import { Inbox } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/design-system/ui/button";

export function PageNotFound() {
  return (
    <div className="grid flex-1 place-items-center py-6">
      <div className="grid max-w-md justify-items-center gap-2 text-center">
        <Inbox aria-hidden="true" className="size-8 text-muted" />
        <h1>Page not found</h1>
        <p className="text-muted">
          The page may have moved, or the link is wrong. Your account and data
          are fine.
        </p>
        <Link
          href="/overview"
          className={buttonVariants({ variant: "primary" })}
        >
          Go to Overview
        </Link>
      </div>
    </div>
  );
}
