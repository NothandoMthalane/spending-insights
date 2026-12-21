import { CircleAlert, Inbox, Info, RefreshCw } from "lucide-react";
import type * as React from "react";
import { cn } from "@/utils/cn";
import { Button } from "./button";

type AlertProps = {
  title: string;
  children?: React.ReactNode;
  tone?: "error" | "empty" | "info";
  // Stacked and centred, for a whole page or panel (empty, not found, error).
  // Inline is for a widget that failed inside a page.
  centered?: boolean;
  onRetry?: () => void;
  retryLabel?: string;
};

const ICONS = { error: CircleAlert, empty: Inbox, info: Info } as const;

export function Alert({
  title,
  children,
  tone = "error",
  centered = false,
  onRetry,
  retryLabel = "Try again",
}: AlertProps) {
  const Icon = ICONS[tone];
  // Only the icon is red: the title stays in the normal text colour so the
  // message is not carried by colour alone.
  const iconColour =
    tone === "error"
      ? "text-up"
      : tone === "info"
        ? "text-primary"
        : "text-muted";
  const retry = onRetry ? (
    <Button onClick={onRetry}>
      <RefreshCw aria-hidden="true" className="size-4" />
      {retryLabel}
    </Button>
  ) : null;

  if (tone === "info") {
    return (
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-lg bg-tint p-3 text-small"
      >
        <Icon
          aria-hidden="true"
          className={cn("mt-0.5 size-4 shrink-0", iconColour)}
        />
        <div>
          <p className="font-medium text-text">{title}</p>
          {children ? <div className="text-muted">{children}</div> : null}
        </div>
      </div>
    );
  }

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex flex-col gap-3",
        centered ? "items-center px-2 py-6 text-center" : "items-start",
      )}
    >
      <div
        className={cn(
          "flex gap-2",
          centered ? "flex-col items-center" : "items-start",
        )}
      >
        <Icon
          aria-hidden="true"
          className={cn(
            "shrink-0",
            centered ? "size-8" : "mt-0.5 size-5",
            iconColour,
          )}
        />
        <div>
          <p className="text-h3 font-semibold text-text">{title}</p>
          {children ? (
            <div className="max-w-[42ch] text-small text-muted">{children}</div>
          ) : null}
        </div>
      </div>
      {retry}
    </div>
  );
}
