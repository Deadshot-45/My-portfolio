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
  createProject,
  deleteProject,
  getProjectById,
  setProjectStatus,
  slugExists,
  updateProject,
} from '@/lib/cms/projects';

function formString(formData: FormData, name: string): string | undefined {
  const value = formData.get(name);
  return typeof value === 'string' ? value : undefined;
}

export async function createProjectAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();

    const title = String(formData.get('title') || '').trim();
    const slug = String(formData.get('slug') || '').trim();

    if (!title || !slug) {
      return errorResult('Title and slug are required.');
    }

    if (await slugExists(slug)) {
      return errorResult('A project with this slug already exists.');
    }

    await createProject({
      title,
      slug,
      shortDescription: formString(formData, 'shortDescription'),
      description: formString(formData, 'description'),
      coverImage: formString(formData, 'coverImage'),
      category: formString(formData, 'category'),
      technologies: formString(formData, 'technologies'),
      liveUrl: formString(formData, 'liveUrl'),
      githubUrl: formString(formData, 'githubUrl'),
      clientName: formString(formData, 'clientName'),
      duration: formString(formData, 'duration'),
      featured: formData.get('featured') === 'on',
      displayOrder: parseInt(String(formData.get('displayOrder') || '0'), 10) || 0,
      seoTitle: formString(formData, 'seoTitle'),
      seoDescription: formString(formData, 'seoDescription'),
      status: (() => {
        const s = String(formData.get('status') || 'DRAFT');
        return s === 'PUBLISHED' || s === 'ARCHIVED' ? s : 'DRAFT';
      })(),
    });

    revalidatePath('/cms/projects');
    revalidatePath(`/projects/${slug}`);
    revalidatePath('/sitemap.xml');
    revalidatePath('/');
    return okResult(`Project "${title}" created successfully.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to create project.'));
  }
}

export async function updateProjectAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();

    const id = String(formData.get('id') || '').trim();
    const slug = String(formData.get('slug') || '').trim();
    const title = String(formData.get('title') || '').trim();

    if (!id || !title || !slug) {
      return errorResult('Title, slug, and project ID are required.');
    }

    const existing = await getProjectById(id);
    if (!existing) {
      return errorResult('Project not found.');
    }

    if (slug !== existing.slug && (await slugExists(slug, id))) {
      return errorResult('A project with this slug already exists.');
    }

    const updated = await updateProject({
      id,
      title,
      slug,
      shortDescription: formString(formData, 'shortDescription'),
      description: formString(formData, 'description'),
      coverImage: formString(formData, 'coverImage'),
      category: formString(formData, 'category'),
      technologies: formString(formData, 'technologies'),
      liveUrl: formString(formData, 'liveUrl'),
      githubUrl: formString(formData, 'githubUrl'),
      clientName: formString(formData, 'clientName'),
      duration: formString(formData, 'duration'),
      featured: formData.get('featured') === 'on',
      displayOrder: parseInt(String(formData.get('displayOrder') || '0'), 10) || 0,
      seoTitle: formString(formData, 'seoTitle'),
      seoDescription: formString(formData, 'seoDescription'),
      status: (() => {
        const s = String(formData.get('status') || 'DRAFT');
        return s === 'PUBLISHED' || s === 'ARCHIVED' ? s : 'DRAFT';
      })(),
    });

    if (!updated) {
      return errorResult('Project could not be updated in the database.');
    }

    revalidatePath('/cms/projects');
    revalidatePath(`/cms/projects/${id}/edit`);
    revalidatePath(`/projects/${existing.slug}`);
    revalidatePath(`/projects/${slug}`);
    revalidatePath('/sitemap.xml');
    revalidatePath('/');
    return okResult(`Project "${title}" updated successfully.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to update project.'));
  }
}

export async function deleteProjectAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const id = String(formData.get('id') || '').trim();
    if (!id) return errorResult('Project ID is required.');
    const project = await getProjectById(id);
    if (!project) return errorResult('Project not found.');
    await deleteProject(id);
    revalidatePath('/cms/projects');
    revalidatePath(`/projects/${project.slug}`);
    revalidatePath('/sitemap.xml');
    revalidatePath('/');
    return okResult(`Project "${project.title}" deleted.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to delete project.'));
  }
}

export async function setProjectStatusAction(formData: FormData): Promise<CmsActionResult> {
  try {
    await requireAdmin();
    const id = String(formData.get('id') || '').trim();
    const status = String(formData.get('status') || '');
    if (!id || (status !== 'DRAFT' && status !== 'PUBLISHED' && status !== 'ARCHIVED')) {
      return errorResult('Invalid project status request.');
    }
    const project = await getProjectById(id);
    if (!project) return errorResult('Project not found.');
    await setProjectStatus(id, status);
    revalidatePath('/cms/projects');
    revalidatePath(`/projects/${project.slug}`);
    revalidatePath('/sitemap.xml');
    revalidatePath('/');
    return okResult(`"${project.title}" marked as ${status.toLowerCase()}.`);
  } catch (err: unknown) {
    return errorResult(toErrorMessage(err, 'Failed to update project status.'));
  }
}
