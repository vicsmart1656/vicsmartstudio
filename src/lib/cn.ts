import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/** Teach tailwind-merge about VicSmart's custom tokens so overrides resolve correctly. */
const twMerge = extendTailwindMerge<"type-scale">({
  extend: {
    theme: {
      radius: ["base"],
    },
    classGroups: {
      "type-scale": [
        {
          type: [
            "display-lg",
            "display-md",
            "headline-lg",
            "headline-md",
            "headline-sm",
            "title-lg",
            "title-md",
            "body-lg",
            "body-md",
            "body-sm",
            "label-lg",
            "label-md",
            "label-sm",
            "mono-md",
            "mono-sm",
          ],
        },
      ],
    },
  },
});

/** Compose class names; later Tailwind classes win over earlier conflicting ones. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
