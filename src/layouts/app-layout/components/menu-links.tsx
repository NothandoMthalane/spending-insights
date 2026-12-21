import { ChartColumn, LayoutDashboard, List } from "lucide-react";
import Link from "next/link";
import { cn } from "@/utils/cn";

const MENU_ITEMS = [
  { href: "/overview", label: "Overview", Icon: LayoutDashboard },
  { href: "/insights", label: "Insights", Icon: ChartColumn },
  { href: "/transactions", label: "Transactions", Icon: List },
] as const;

// A page inside a section (e.g. one transaction) marks the section.
function isCurrent(href: string, currentPath: string) {
  return currentPath === href || currentPath.startsWith(`${href}/`);
}

// The bar on the current item is the cue that isn't colour; the weight is another.
const PLACEMENT_CLASS = {
  sidebar:
    "min-h-11 gap-3 px-3 before:inset-y-2 before:left-0 before:w-1 hover:bg-tint",
  bottom:
    "min-h-11 flex-col justify-center gap-0.5 p-1.5 text-label before:inset-x-4 before:top-0 before:h-1",
} as const;

export function MenuLinks({
  currentPath,
  placement,
  search = "",
}: {
  currentPath: string;
  placement: "sidebar" | "bottom";
  // The period, as "?month=..." or "", so it follows the person between pages.
  search?: string;
}) {
  return MENU_ITEMS.map(({ href, label, Icon }) => {
    const current = isCurrent(href, currentPath);
    return (
      <Link
        key={href}
        href={`${href}${search}`}
        aria-current={current ? "page" : undefined}
        className={cn(
          "relative flex items-center rounded-lg text-muted before:absolute before:rounded-full",
          PLACEMENT_CLASS[placement],
          current && "bg-tint font-semibold text-primary before:bg-primary",
        )}
      >
        <Icon aria-hidden="true" className="size-5 flex-none" />
        <span>{label}</span>
      </Link>
    );
  });
}
