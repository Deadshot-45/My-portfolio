import sharp from 'sharp';

export type TargetImageFormat = 'avif' | 'webp';

const CONVERTIBLE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const WHITELISTED_IMAGE_HOSTS = new Set([
  'images.unsplash.com',
  'ik.imagekit.io',
  'cdn.sanity.io',
  's0.wp.com',
]);

export interface ConvertedUploadImage {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  converted: boolean;
}

export function replaceExtension(filename: string, ext: string): string {
  const dotIdx = filename.lastIndexOf('.');
  const base = dotIdx > 0 ? filename.slice(0, dotIdx) : filename;
  return `${base}.${ext}`;
}

/**
 * Converts raster image uploads (JPEG, PNG, WebP, AVIF) to AVIF or WebP via sharp
 * before uploading to ImageKit or local storage. Leaves GIFs and PDFs untouched.
 */
export async function convertImageForUpload(
  buffer: Buffer,
  originalName: string,
  mimeType: string,
  targetFormat: TargetImageFormat = 'avif'
): Promise<ConvertedUploadImage> {
  if (!CONVERTIBLE_MIME_TYPES.has(mimeType)) {
    return {
      buffer,
      originalName,
      mimeType,
      size: buffer.length,
      converted: false,
    };
  }

  const pipeline = sharp(buffer).rotate();
  const formatted =
    targetFormat === 'webp'
      ? pipeline.webp({ quality: 82, effort: 4 })
      : pipeline.avif({ quality: 65, effort: 4 });

  const { data, info } = await formatted.toBuffer({ resolveWithObject: true });

  return {
    buffer: data,
    originalName: replaceExtension(originalName, targetFormat),
    mimeType: `image/${targetFormat}`,
    size: data.length,
    width: info.width,
    height: info.height,
    converted: true,
  };
}

/**
 * Checks whether an image URL can be safely optimized by next/image
 * (local public paths or hostnames configured in next.config.mjs remotePatterns).
 */
export function isNextImageSupported(src?: string | null): boolean {
  if (!src) return false;
  if (src.startsWith('/') && !src.startsWith('//')) return true;
  try {
    const parsed = new URL(src);
    return parsed.protocol === 'https:' && WHITELISTED_IMAGE_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}
