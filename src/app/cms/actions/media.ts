'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import {
  CmsActionResult,
  errorResult,
  okResult,
  toErrorMessage,
} from '@/lib/cms/actionResult';
import { getMedia, deleteMediaRecord, deleteUploadFile, isMediaReferenced } from '@/lib/media';
import { hasImagekitConfig, deletePortfolioMedia } from '@/lib/imagekit';

export async function deleteMediaAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const id = String(formData.get('id') || '').trim();
    if (!id) return errorResult('Media ID is required.');
    const media = await getMedia(id);
    if (!media) return errorResult('Media file not found.');
    if (await isMediaReferenced(media.url)) {
      return errorResult('Cannot delete media while it is referenced by portfolio content.');
    }
    await deleteMediaRecord(id);
    if (media.fileId && hasImagekitConfig()) {
      try {
        await deletePortfolioMedia(media.fileId);
      } catch {
        // safe fallback if external file was already removed
      }
    } else {
      await deleteUploadFile(media.filename);
    }
    revalidatePath('/cms/media');
    return okResult(`Deleted "${media.originalName || media.filename}".`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to delete media file.'));
  }
}
