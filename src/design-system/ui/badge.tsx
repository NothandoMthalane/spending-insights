import type * as React from "react";
import { cn } from "@/utils/cn";

type BadgeProps = React.ComponentProps<"span">;

export function Badge({ className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-tint px-2 text-[12px] leading-[1.6] font-medium text-text",
        className,
      )}
      {...props}
    />
  );
}
