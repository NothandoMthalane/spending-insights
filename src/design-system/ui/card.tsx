import type * as React from "react";
import { cn } from "@/utils/cn";

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-xl border border-line bg-card p-4 desktop:px-6 desktop:py-5",
        className,
      )}
      {...props}
    />
  );
}
