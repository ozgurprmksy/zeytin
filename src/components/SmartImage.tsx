"use client";

import React from "react";
import Image, { ImageProps } from "next/image";

interface SmartImageProps extends Omit<ImageProps, "src" | "alt"> {
  src: string;
  alt: string;
}

/**
 * Wrapper around `next/image` that automatically enables optimization for
 * local/remote HTTPS assets and safely falls back to `unoptimized` for
 * inline base64 data URIs (e.g. instant admin uploads or webcam label previews).
 */
export function SmartImage({ src, alt, unoptimized, ...rest }: SmartImageProps) {
  const safeSrc = src?.trim() || "/images/early-harvest-bottle.jpg";
  const isInlineData = safeSrc.startsWith("data:") || safeSrc.startsWith("blob:");

  return (
    <Image
      src={safeSrc}
      alt={alt}
      unoptimized={unoptimized ?? isInlineData}
      {...rest}
    />
  );
}
