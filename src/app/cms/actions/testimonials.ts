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
  createTestimonial,
  deleteTestimonial,
  getTestimonialById,
  setTestimonialStatus,
  updateTestimonial,
} from '@/lib/cms/testimonials';

function formString(formData: FormData, name: string): string | undefined {
  const value = formData.get(name);
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

export async function createTestimonialAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const clientName = String(formData.get('clientName') || '').trim();
    const content = String(formData.get('content') || '').trim();
    if (!clientName || !content) {
      return errorResult('Client name and testimonial content are required.');
    }

    await createTestimonial({
      clientName,
      clientDesignation: formString(formData, 'clientDesignation'),
      company: formString(formData, 'company'),
      content,
      avatar: formString(formData, 'avatar'),
      rating: formData.get('rating') ? parseInt(String(formData.get('rating')), 10) : undefined,
      featured: formData.get('featured') === 'on' || formData.get('featured') === 'true',
      displayOrder: parseInt(String(formData.get('displayOrder') || '0'), 10) || 0,
      status: String(formData.get('status') || 'DRAFT'),
    });

    revalidatePath('/cms/testimonials');
    revalidatePath('/');
    return okResult(`Testimonial from "${clientName}" created successfully.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to create testimonial.'));
  }
}

export async function updateTestimonialAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const id = String(formData.get('id') || '').trim();
    const clientName = String(formData.get('clientName') || '').trim();
    const content = String(formData.get('content') || '').trim();
    if (!id || !clientName || !content) {
      return errorResult('ID, client name, and testimonial content are required.');
    }

    const existing = await getTestimonialById(id);
    if (!existing) {
      return errorResult('Testimonial not found.');
    }

    const updated = await updateTestimonial({
      id,
      clientName,
      clientDesignation: formString(formData, 'clientDesignation'),
      company: formString(formData, 'company'),
      content,
      avatar: formString(formData, 'avatar'),
      rating: formData.get('rating') ? parseInt(String(formData.get('rating')), 10) : undefined,
      featured: formData.get('featured') === 'on' || formData.get('featured') === 'true',
      displayOrder: parseInt(String(formData.get('displayOrder') || '0'), 10) || 0,
      status: String(formData.get('status') || 'DRAFT'),
    });

    if (!updated) {
      return errorResult('Testimonial could not be updated.');
    }

    revalidatePath('/cms/testimonials');
    revalidatePath('/');
    return okResult(`Testimonial from "${clientName}" updated successfully.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to update testimonial.'));
  }
}

export async function deleteTestimonialAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const id = String(formData.get('id') || '').trim();
    if (!id) return errorResult('Testimonial ID is required.');
    const existing = await getTestimonialById(id);
    if (!existing) return errorResult('Testimonial not found.');
    await deleteTestimonial(id);
    revalidatePath('/cms/testimonials');
    revalidatePath('/');
    return okResult(`Testimonial from "${existing.clientName}" deleted.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to delete testimonial.'));
  }
}

export async function setTestimonialStatusAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const id = String(formData.get('id') || '').trim();
    const status = String(formData.get('status') || '');
    if (!id || !status) {
      return errorResult('Testimonial ID and status are required.');
    }
    const existing = await getTestimonialById(id);
    if (!existing) return errorResult('Testimonial not found.');
    await setTestimonialStatus(id, status);
    revalidatePath('/cms/testimonials');
    revalidatePath('/');
    return okResult(`Testimonial from "${existing.clientName}" marked as ${status.toLowerCase()}.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to update testimonial status.'));
  }
}
