import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { ensureUploadDir, safeFilename, validateUpload, createMedia } from '@/lib/media';
import { hasImagekitConfig, uploadPortfolioMedia } from '@/lib/imagekit';
import { convertImageForUpload, type TargetImageFormat } from '@/lib/imageTransform';
import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { revalidatePath } from 'next/cache';

const UPLOAD_DIR = join(process.cwd(), 'public', 'uploads');

export async function GET() {
  const { user } = await getSession();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  await ensureUploadDir();
  const { listMedia } = await import('@/lib/media');
  const media = await listMedia();
  return NextResponse.json({ media });
}

export async function POST(request: Request) {
  const { user } = await getSession();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get('file') as File | null;
  if (!file) {
    return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
  }

  const validation = validateUpload(file);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const requestedFormat = formData.get('format');
  const targetFormat: TargetImageFormat =
    requestedFormat === 'webp' ? 'webp' : 'avif';

  const rawBuffer = Buffer.from(await file.arrayBuffer());
  const processed = await convertImageForUpload(
    rawBuffer,
    file.name,
    file.type,
    targetFormat
  );

  const filename = safeFilename(processed.originalName);
  const buffer = processed.buffer;

  let mediaUrl = `/uploads/${filename}`;
  let fileId: string | null = null;
  let imgWidth: number | undefined = processed.width;
  let imgHeight: number | undefined = processed.height;

  // Use ImageKit cloud CDN when configured, otherwise fall back to local disk
  if (hasImagekitConfig()) {
    try {
      const ikResult = await uploadPortfolioMedia({
        buffer,
        originalname: processed.originalName,
        mimetype: processed.mimeType,
      });
      mediaUrl = ikResult.url;
      fileId = ikResult.fileId;
      imgWidth = ikResult.width ?? processed.width;
      imgHeight = ikResult.height ?? processed.height;
    } catch (err) {
      console.error('[ImageKit Upload Error] Falling back to local storage:', err);
      await ensureUploadDir();
      await fs.writeFile(join(UPLOAD_DIR, filename), buffer);
    }
  } else {
    await ensureUploadDir();
    await fs.writeFile(join(UPLOAD_DIR, filename), buffer);
  }

  const media = await createMedia({
    filename,
    originalName: processed.originalName,
    url: mediaUrl,
    fileId,
    mimeType: processed.mimeType,
    size: processed.size,
    width: imgWidth,
    height: imgHeight,
    uploadedBy: user.id,
  });

  revalidatePath('/cms/media');
  return NextResponse.json({ media });
}
