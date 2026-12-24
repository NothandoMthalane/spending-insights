import { cn } from "@/utils/cn";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 34 34"
      fill="currentColor"
      className={cn("size-8 flex-none", className)}
    >
      <rect x="3" y="18" width="7" height="13" rx="2" />
      <rect x="13.5" y="11" width="7" height="20" rx="2" />
      <rect x="24" y="3" width="7" height="28" rx="2" />
    </svg>
  );
}
