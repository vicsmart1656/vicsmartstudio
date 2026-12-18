import Image from "next/image";
import { cn } from "@/lib/cn";

/**
 * Image for admin-supplied URLs. Local paths (/images/…) go through next/image
 * (optimised); external https links use a plain <img>, since next/image only
 * accepts pre-approved hosts. Fills its positioned parent.
 */
export function MediaImage({
  src,
  alt,
  sizes,
  priority = false,
  className,
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  // Site images go through next/image; uploads (/api/media/…) are already sized.
  if (src.startsWith("/") && !src.startsWith("/api/")) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={cn("object-cover", className)}
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- external, admin-supplied host
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      className={cn("absolute inset-0 size-full object-cover", className)}
    />
  );
}
