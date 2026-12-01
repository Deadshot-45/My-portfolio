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
  createService,
  deleteService,
  getServiceById,
  setServiceActive,
  slugExistsService,
  updateService,
} from '@/lib/cms/services';

function formString(formData: FormData, name: string): string | undefined {
  const value = formData.get(name);
  return typeof value === 'string' ? value : undefined;
}

export async function createServiceAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const title = String(formData.get('title') || '').trim();
    const slug = String(formData.get('slug') || '').trim();
    if (!title || !slug) {
      return errorResult('Title and slug are required.');
    }
    if (await slugExistsService(slug)) {
      return errorResult('A service with this slug already exists.');
    }

    await createService({
      title,
      slug,
      shortDescription: formString(formData, 'shortDescription'),
      description: formString(formData, 'description'),
      icon: formString(formData, 'icon'),
      features: formString(formData, 'features'),
      displayOrder: parseInt(String(formData.get('displayOrder') || '0'), 10) || 0,
      active: formData.get('active') === 'on',
      seoTitle: formString(formData, 'seoTitle'),
      seoDescription: formString(formData, 'seoDescription'),
    });

    revalidatePath('/cms/services');
    revalidatePath('/');
    return okResult(`Service "${title}" created successfully.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to create service.'));
  }
}

export async function updateServiceAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const id = String(formData.get('id') || '').trim();
    const slug = String(formData.get('slug') || '').trim();
    const title = String(formData.get('title') || '').trim();
    if (!id || !title || !slug) {
      return errorResult('Title, slug, and service ID are required.');
    }

    const existing = await getServiceById(id);
    if (!existing) {
      return errorResult('Service not found.');
    }
    if (slug !== existing.slug && (await slugExistsService(slug, id))) {
      return errorResult('A service with this slug already exists.');
    }

    const updated = await updateService({
      id,
      title,
      slug,
      shortDescription: formString(formData, 'shortDescription'),
      description: formString(formData, 'description'),
      icon: formString(formData, 'icon'),
      features: formString(formData, 'features'),
      displayOrder: parseInt(String(formData.get('displayOrder') || '0'), 10) || 0,
      active: formData.get('active') === 'on',
      seoTitle: formString(formData, 'seoTitle'),
      seoDescription: formString(formData, 'seoDescription'),
    });

    if (!updated) {
      return errorResult('Service could not be updated in the database.');
    }

    revalidatePath('/cms/services');
    revalidatePath(`/cms/services/${id}/edit`);
    revalidatePath('/');
    return okResult(`Service "${title}" updated successfully.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to update service.'));
  }
}

export async function deleteServiceAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const id = String(formData.get('id') || '').trim();
    if (!id) return errorResult('Service ID is required.');
    const existing = await getServiceById(id);
    if (!existing) return errorResult('Service not found.');
    await deleteService(id);
    revalidatePath('/cms/services');
    revalidatePath('/');
    return okResult(`Service "${existing.title}" deleted.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to delete service.'));
  }
}

export async function setServiceActiveAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const id = String(formData.get('id') || '').trim();
    const active = formData.get('active') === 'true';
    if (!id) return errorResult('Service ID is required.');
    const existing = await getServiceById(id);
    if (!existing) return errorResult('Service not found.');
    await setServiceActive(id, active);
    revalidatePath('/cms/services');
    revalidatePath('/');
    return okResult(`Service "${existing.title}" ${active ? 'activated' : 'deactivated'}.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to update service status.'));
  }
}
