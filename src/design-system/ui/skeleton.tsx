import type * as React from "react";
import { cn } from "@/utils/cn";

export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={cn("rounded-md bg-tint motion-safe:animate-pulse", className)}
      {...props}
    />
  );
}
