import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/utils/cn";

export const buttonVariants = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg text-body font-medium disabled:opacity-50 disabled:pointer-events-none",
  {
    variants: {
      variant: {
        outline: "border border-field bg-card px-4 text-text",
        primary: "border border-primary bg-primary px-4 text-on-primary",
        link: "px-2 text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "",
        icon: "min-w-11 px-0",
      },
    },
    defaultVariants: { variant: "outline", size: "default" },
  },
);

type ButtonProps = Omit<React.ComponentProps<"button">, "aria-label"> &
  Pick<VariantProps<typeof buttonVariants>, "variant"> &
  (
    | { size?: "default"; "aria-label"?: string }
    // Icon-only buttons have no visible text, so a label is mandatory.
    | { size: "icon"; "aria-label": string }
  );

export function Button({
  className,
  variant,
  size,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
