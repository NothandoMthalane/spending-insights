import { ChartColumn, LayoutDashboard, List } from "lucide-react";
import Link from "next/link";
import { cn } from "@/utils/cn";

const MENU_ITEMS = [
  { href: "/overview", label: "Overview", Icon: LayoutDashboard },
  { href: "/insights", label: "Insights", Icon: ChartColumn },
  { href: "/transactions", label: "Transactions", Icon: List },
] as const;

function isCurrent(href: string, currentPath: string) {
  return currentPath === href || currentPath.startsWith(`${href}/`);
}

const PLACEMENT_CLASS = {
  sidebar: "min-h-12 gap-3.5 rounded-2xl px-4 text-on-nav hover:bg-nav-hover",
  bottom: "min-h-14 flex-col justify-center gap-1 text-label text-muted",
} as const;

const CURRENT_CLASS = {
  sidebar: "bg-on-nav font-semibold text-nav hover:bg-on-nav",
  bottom: "font-semibold text-primary",
} as const;

export function MenuLinks({
  currentPath,
  placement,
  search = "",
}: {
  currentPath: string;
  placement: "sidebar" | "bottom";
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
          "flex items-center",
          PLACEMENT_CLASS[placement],
          current && CURRENT_CLASS[placement],
        )}
      >
        <span
          className={cn(
            "flex flex-none items-center justify-center",
            placement === "bottom" && "h-7.5 w-14 rounded-full",
            placement === "bottom" && current && "bg-tint",
          )}
        >
          <Icon aria-hidden="true" className="size-5" />
        </span>
        <span>{label}</span>
      </Link>
    );
  });
}
