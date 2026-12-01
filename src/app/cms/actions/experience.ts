'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import {
  CmsActionResult,
  errorResult,
  okResult,
  toErrorMessage,
} from '@/lib/cms/actionResult';
import {
  createExperience,
  deleteExperience,
  getExperienceById,
  updateExperience,
} from '@/lib/cms/experience';

function formString(formData: FormData, name: string): string | undefined {
  const value = formData.get(name);
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

export async function createExperienceAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const title = String(formData.get('title') || '').trim();
    const company = String(formData.get('company') || '').trim();

    if (!title || !company) {
      return errorResult('Job title and company name are required.');
    }

    const startDateStr = formString(formData, 'startDate');
    const endDateStr = formString(formData, 'endDate');
    const current = formData.get('current') === 'on' || formData.get('current') === 'true';

    await createExperience({
      title,
      company,
      employmentType: formString(formData, 'employmentType') || 'Full-time',
      startDate: startDateStr ? new Date(startDateStr) : undefined,
      endDate: current ? undefined : endDateStr ? new Date(endDateStr) : undefined,
      current,
      description: formString(formData, 'description'),
      technologies: formString(formData, 'technologies'),
      displayOrder: parseInt(String(formData.get('displayOrder') || '0'), 10) || 0,
    });

    revalidatePath('/cms/experience');
    revalidatePath('/');
    return okResult(`Experience "${title}" at ${company} added.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to add experience record.'));
  }
}

export async function updateExperienceAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const id = String(formData.get('id') || '').trim();
    const title = String(formData.get('title') || '').trim();
    const company = String(formData.get('company') || '').trim();

    if (!id || !title || !company) {
      return errorResult('ID, job title, and company are required.');
    }

    const existing = await getExperienceById(id);
    if (!existing) {
      return errorResult('Experience record not found.');
    }

    const startDateStr = formString(formData, 'startDate');
    const endDateStr = formString(formData, 'endDate');
    const current = formData.get('current') === 'on' || formData.get('current') === 'true';

    const updated = await updateExperience({
      id,
      title,
      company,
      employmentType: formString(formData, 'employmentType') || 'Full-time',
      startDate: startDateStr ? new Date(startDateStr) : undefined,
      endDate: current ? undefined : endDateStr ? new Date(endDateStr) : undefined,
      current,
      description: formString(formData, 'description'),
      technologies: formString(formData, 'technologies'),
      displayOrder: parseInt(String(formData.get('displayOrder') || '0'), 10) || 0,
    });

    if (!updated) {
      return errorResult('Experience record could not be updated.');
    }

    revalidatePath('/cms/experience');
    revalidatePath('/');
    return okResult(`Experience "${title}" updated successfully.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to update experience record.'));
  }
}

export async function deleteExperienceAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const id = String(formData.get('id') || '').trim();
    if (!id) return errorResult('Experience ID is required.');
    const existing = await getExperienceById(id);
    if (!existing) return errorResult('Experience record not found.');
    await deleteExperience(id);
    revalidatePath('/cms/experience');
    revalidatePath('/');
    return okResult(`Experience "${existing.title}" deleted.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to delete experience record.'));
  }
}
