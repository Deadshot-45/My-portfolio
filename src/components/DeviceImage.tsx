'use client';

import Image, { type ImageProps } from 'next/image';
import { imagekitLoader, isImageKitUrl } from '@/lib/imagekitLoader';

/**
 * Renders an optimized responsive image. For ImageKit URLs, delegates directly
 * to ImageKit's CDN transform (`tr=w-<width>,q-<quality>,f-auto`) so mobile,
 * tablet, and desktop devices receive device-tailored widths and AVIF/WebP formats.
 */
export function DeviceImage({ src, alt, ...props }: ImageProps) {
  const srcStr = typeof src === 'string' ? src : '';
  return (
    <Image
      {...props}
      src={src}
      alt={alt}
      loader={isImageKitUrl(srcStr) ? imagekitLoader : undefined}
    />
  );
}
