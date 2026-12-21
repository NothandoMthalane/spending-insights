import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The font sizes come from src/design-system/tokens/theme.css. Without
// this, tailwind-merge reads `text-body` as a colour and drops it when a
// real colour such as `text-text` is also present.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: ["amount", "h1", "h2", "h3", "body", "small", "label"],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
