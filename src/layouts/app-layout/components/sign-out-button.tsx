import { LogOut } from "lucide-react";
import { cn } from "@/utils/cn";

// A plain form post, so sign out works before the page has hydrated and the
// route can clear the httpOnly cookie that client code can't touch.
export function SignOutButton({
  showLabel = false,
  className,
}: {
  showLabel?: boolean;
  className?: string;
}) {
  return (
    <form method="post" action="/api/auth/sign-out">
      <button
        type="submit"
        aria-label={showLabel ? undefined : "Sign out"}
        className={cn(
          "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-text hover:bg-tint",
          className,
        )}
      >
        <LogOut aria-hidden="true" className="size-5" />
        {showLabel ? <span>Sign out</span> : null}
      </button>
    </form>
  );
}
