import { ChevronDown } from "lucide-react";
import type * as React from "react";
import { cn } from "@/utils/cn";

type FieldProps = {
  label: string;
  icon?: React.ReactNode;
  children: React.ReactElement;
  className?: string;
};

export function Field({ label, icon, children, className }: FieldProps) {
  return (
    <label
      className={cn(
        "relative flex min-h-11 items-center gap-2 rounded-lg border border-field bg-card px-3 text-muted focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary",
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
  return (
    <>
      <select
        className={cn(
          CONTROL,
          "-my-px -mr-3 min-h-11 cursor-pointer self-stretch pr-9",
          className,
        )}
        {...props}
      />
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 size-4"
      />
    </>
  );
}
