import type { LucideIcon } from "lucide-react";
import { cn } from "@/utils/cn";

type CategoryIconProps = {
  icon: LucideIcon;
  size?: "default" | "large";
};

// Decorative: the category name is always shown beside it as text.
export function CategoryIcon({
  icon: Icon,
  size = "default",
}: CategoryIconProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-tint text-primary",
        size === "large" ? "size-12" : "size-9",
      )}
    >
      <Icon className={size === "large" ? "size-6" : "size-[18px]"} />
    </span>
  );
}
