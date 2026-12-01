import type { ImageLoaderProps } from 'next/image';

export const STATIC_IMAGEKIT_URLS = {
  heroSunset: 'https://ik.imagekit.io/ri6vtnlrr/portfolio_static/hero-sunset.jpg',
  crmPlatform: 'https://ik.imagekit.io/ri6vtnlrr/portfolio_static/projects/crm-platform.jpg',
  imessageWeb: 'https://ik.imagekit.io/ri6vtnlrr/portfolio_static/projects/imessage-web.jpg',
  vaultVogue: 'https://ik.imagekit.io/ri6vtnlrr/portfolio_static/projects/vault-vogue.jpg',
} as const;

export function isImageKitUrl(src: string): boolean {
  return src.startsWith('https://ik.imagekit.io/');
}

/**
 * Custom Next.js Image loader for ImageKit CDN URLs.
 * Delivers exact viewport-matched widths (`w-${width}`) and negotiates AVIF/WebP (`f-auto`)
 * automatically per device/browser.
 */
export function imagekitLoader({ src, width, quality }: ImageLoaderProps): string {
  const q = quality ?? 80;
  if (isImageKitUrl(src)) {
    const separator = src.includes('?') ? '&' : '?';
    return `${src}${separator}tr=w-${width},q-${q},f-auto`;
  }
  return src;
}
