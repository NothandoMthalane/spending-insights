import type * as React from "react";
import { cn } from "@/utils/cn";

type FieldProps = {
  label: string;
  icon?: React.ReactNode;
  children: React.ReactElement;
  className?: string;
};

// Wraps a native input or select: bordered 44px-tall box with an optional
// leading icon, a visible-to-assistive-tech label and the global focus ring.
export function Field({ label, icon, children, className }: FieldProps) {
  return (
    <label
      className={cn(
        "flex min-h-11 items-center gap-2 rounded-lg border border-field bg-card px-3 text-muted focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary",
        className,
      )}
    >
      <span className="sr-only">{label}</span>
      {icon ? (
        <span aria-hidden="true" className="shrink-0 [&>svg]:size-4">
          {icon}
        </span>
      ) : null}
      {children}
    </label>
  );
}

const CONTROL =
  "min-w-0 flex-1 appearance-none bg-transparent text-[16px] text-text outline-none placeholder:text-muted";

export function TextInput({
  className,
  ...props
}: React.ComponentProps<"input">) {
  return <input className={cn(CONTROL, className)} {...props} />;
}

export function Select({
  className,
  ...props
}: React.ComponentProps<"select">) {
  return <select className={cn(CONTROL, className)} {...props} />;
}
