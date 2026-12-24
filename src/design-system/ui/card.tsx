import type * as React from "react";
import { cn } from "@/utils/cn";

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-card border border-line bg-card p-5 shadow-card desktop:p-6",
        className,
      )}
      {...props}
    />
  );
}
