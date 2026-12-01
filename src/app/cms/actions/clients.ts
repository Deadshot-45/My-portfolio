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
  createClient,
  deleteClient,
  getClientById,
  setClientActive,
  slugExistsClient,
  updateClient,
} from '@/lib/cms/clients';

function formString(formData: FormData, name: string): string | undefined {
  const value = formData.get(name);
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

export async function createClientAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const name = String(formData.get('name') || '').trim();
    let slug = String(formData.get('slug') || '').trim();
    if (!slug && name) {
      slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    }

    if (!name || !slug) {
      return errorResult('Client name and slug are required.');
    }

    if (await slugExistsClient(slug)) {
      return errorResult('A client with this slug already exists.');
    }

    await createClient({
      name,
      slug,
      logo: formString(formData, 'logo'),
      websiteUrl: formString(formData, 'websiteUrl'),
      description: formString(formData, 'description'),
      displayOrder: parseInt(String(formData.get('displayOrder') || '0'), 10) || 0,
      active: formData.get('active') === 'on' || formData.get('active') === 'true',
    });

    revalidatePath('/cms/clients');
    revalidatePath('/');
    return okResult(`Client "${name}" added successfully.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to create client.'));
  }
}

export async function updateClientAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const id = String(formData.get('id') || '').trim();
    const name = String(formData.get('name') || '').trim();
    const slug = String(formData.get('slug') || '').trim();

    if (!id || !name || !slug) {
      return errorResult('ID, client name, and slug are required.');
    }

    const existing = await getClientById(id);
    if (!existing) {
      return errorResult('Client not found.');
    }

    if (slug !== existing.slug && (await slugExistsClient(slug, id))) {
      return errorResult('A client with this slug already exists.');
    }

    const updated = await updateClient({
      id,
      name,
      slug,
      logo: formString(formData, 'logo'),
      websiteUrl: formString(formData, 'websiteUrl'),
      description: formString(formData, 'description'),
      displayOrder: parseInt(String(formData.get('displayOrder') || '0'), 10) || 0,
      active: formData.get('active') === 'on' || formData.get('active') === 'true',
    });

    if (!updated) {
      return errorResult('Client could not be updated in the database.');
    }

    revalidatePath('/cms/clients');
    revalidatePath('/');
    return okResult(`Client "${name}" updated successfully.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to update client.'));
  }
}

export async function deleteClientAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const id = String(formData.get('id') || '').trim();
    if (!id) return errorResult('Client ID is required.');
    const existing = await getClientById(id);
    if (!existing) return errorResult('Client not found.');
    await deleteClient(id);
    revalidatePath('/cms/clients');
    revalidatePath('/');
    return okResult(`Client "${existing.name}" deleted.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to delete client.'));
  }
}

export async function setClientActiveAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const id = String(formData.get('id') || '').trim();
    const active = formData.get('active') === 'true';
    if (!id) return errorResult('Client ID is required.');
    const existing = await getClientById(id);
    if (!existing) return errorResult('Client not found.');
    await setClientActive(id, active);
    revalidatePath('/cms/clients');
    revalidatePath('/');
    return okResult(`Client "${existing.name}" ${active ? 'activated' : 'deactivated'}.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to update client status.'));
  }
}
