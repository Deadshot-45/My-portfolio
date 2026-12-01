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
  createSkill,
  deleteSkill,
  getSkillById,
  setSkillActive,
  updateSkill,
} from '@/lib/cms/skills';

function formString(formData: FormData, name: string): string | undefined {
  const value = formData.get(name);
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

export async function createSkillAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const name = String(formData.get('name') || '').trim();

    if (!name) {
      return errorResult('Skill name is required.');
    }

    await createSkill({
      name,
      category: formString(formData, 'category') || 'Frontend',
      icon: formString(formData, 'icon'),
      level: formString(formData, 'level') || 'Advanced',
      displayOrder: parseInt(String(formData.get('displayOrder') || '0'), 10) || 0,
      active: formData.get('active') === 'on' || formData.get('active') === 'true',
    });

    revalidatePath('/cms/skills');
    revalidatePath('/');
    return okResult(`Skill "${name}" added successfully.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to add skill.'));
  }
}

export async function updateSkillAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const id = String(formData.get('id') || '').trim();
    const name = String(formData.get('name') || '').trim();

    if (!id || !name) {
      return errorResult('ID and skill name are required.');
    }

    const existing = await getSkillById(id);
    if (!existing) {
      return errorResult('Skill not found.');
    }

    const updated = await updateSkill({
      id,
      name,
      category: formString(formData, 'category') || 'Frontend',
      icon: formString(formData, 'icon'),
      level: formString(formData, 'level') || 'Advanced',
      displayOrder: parseInt(String(formData.get('displayOrder') || '0'), 10) || 0,
      active: formData.get('active') === 'on' || formData.get('active') === 'true',
    });

    if (!updated) {
      return errorResult('Skill could not be updated.');
    }

    revalidatePath('/cms/skills');
    revalidatePath('/');
    return okResult(`Skill "${name}" updated successfully.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to update skill.'));
  }
}

export async function deleteSkillAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const id = String(formData.get('id') || '').trim();
    if (!id) return errorResult('Skill ID is required.');
    const existing = await getSkillById(id);
    if (!existing) return errorResult('Skill not found.');
    await deleteSkill(id);
    revalidatePath('/cms/skills');
    revalidatePath('/');
    return okResult(`Skill "${existing.name}" deleted.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to delete skill.'));
  }
}

export async function setSkillActiveAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const id = String(formData.get('id') || '').trim();
    const active = formData.get('active') === 'true';
    if (!id) return errorResult('Skill ID is required.');
    const existing = await getSkillById(id);
    if (!existing) return errorResult('Skill not found.');
    await setSkillActive(id, active);
    revalidatePath('/cms/skills');
    revalidatePath('/');
    return okResult(`Skill "${existing.name}" ${active ? 'activated' : 'deactivated'}.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to update skill status.'));
  }
}
