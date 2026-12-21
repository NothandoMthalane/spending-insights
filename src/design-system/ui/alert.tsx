import { CircleAlert, Inbox, RefreshCw } from "lucide-react";
import type * as React from "react";
import { cn } from "@/utils/cn";
import { Button } from "./button";

type AlertProps = {
  title: string;
  children?: React.ReactNode;
  tone?: "error" | "empty";
  onRetry?: () => void;
  retryLabel?: string;
};

export function Alert({
  title,
  children,
  tone = "error",
  onRetry,
  retryLabel = "Try again",
}: AlertProps) {
  const isError = tone === "error";
  const Icon = isError ? CircleAlert : Inbox;
  return (
    <div
      role={isError ? "alert" : "status"}
      className="flex flex-col items-start gap-3"
    >
      <div className="flex items-start gap-2">
        <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <div>
          <p
            className={cn(
              "text-h3 font-semibold",
              isError ? "text-up" : "text-text",
            )}
          >
            {title}
          </p>
          {children ? (
            <div className="text-small text-muted">{children}</div>
          ) : null}
        </div>
      </div>
      {onRetry ? (
        <Button onClick={onRetry}>
          <RefreshCw aria-hidden="true" className="size-4" />
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
