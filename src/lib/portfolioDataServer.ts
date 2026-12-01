import { unstable_cache } from 'next/cache';
import { getPublishedProjects, CmsProject } from '@/lib/cms/projects';
import { getActiveServices, CmsService } from '@/lib/cms/services';
import { getActiveClients, CmsClient } from '@/lib/cms/clients';
import { getPublishedTestimonials, CmsTestimonial } from '@/lib/cms/testimonials';
import { getProfile, CmsProfile } from '@/lib/cms/profile';
import { listExperience, CmsExperience } from '@/lib/cms/experience';
import { listSiteSettings, CmsSiteSetting } from '@/lib/cms/settings';
import { isSanityConfigured, sanityFetch } from '@/lib/sanity/client';
import {
  SANITY_PROJECTS_QUERY,
  SANITY_PROFILE_QUERY,
  SANITY_TESTIMONIALS_QUERY,
  SANITY_CLIENTS_QUERY,
  SANITY_EXPERIENCE_QUERY,
} from '@/lib/sanity/queries';
import {
  SanityProject,
  SanityProfile,
  SanityTestimonial,
  SanityClient,
  SanityExperience,
} from '@/lib/sanity/types';
import {
  mapSanityProjectToFrontend,
  mapSanityProfileToFrontend,
  mapSanityTestimonialToFrontend,
  mapSanityClientToFrontend,
  mapSanityExperienceToFrontend,
} from '@/lib/sanity/mappers';
import {
  PROJECTS,
  SERVICES,
  CLIENT_MARKS,
  CLIENT_REVIEWS,
  USER_PROFILE,
  WORK_EXPERIENCE,
} from '@/data/portfolioData';
import {
  Project,
  ProjectCategory,
  ClientMark,
  ClientReview,
  ExperienceItem,
  UserProfile,
} from '@/types/index';

export interface PortfolioDataPayload {
  projects: Project[];
  services: CmsService[] | typeof SERVICES;
  clients: ClientMark[];
  testimonials: ClientReview[];
  profile: UserProfile;
  experiences: ExperienceItem[];
  settings: Record<string, string>;
}

function mapCmsProjectToFrontendProject(cms: CmsProject): Project {
  const legacy = cms as CmsProject & {
    tags?: string[];
    metrics?: { label: string; value: string }[];
    deliverables?: string[];
    location?: string;
    year?: string;
    accentColor?: string;
    categoryLabel?: string;
    imagePlaceholder?: {
      badge: string;
      headline: string;
      gradientFrom: string;
      gradientTo: string;
    };
  };

  const tags = cms.technologies
    ? cms.technologies.split(',').map((t) => t.trim()).filter(Boolean)
    : Array.isArray(legacy.tags) && legacy.tags.length > 0
      ? legacy.tags
      : [];

  const category = (['websites', 'ecommerce', 'threejs', 'ai'].includes(cms.category || '')
    ? cms.category
    : 'websites') as ProjectCategory;

  const categoryLabels: Record<ProjectCategory, string> = {
    all: 'All Work',
    websites: 'Full-Stack Website',
    ecommerce: 'E-Commerce Platform',
    threejs: '3D & Interactive WebGL',
    ai: 'AI Assistant & Automation',
  };

  return {
    id: cms.slug || cms.id,
    title: cms.title,
    client: cms.clientName || 'Mayank Sahu',
    location: legacy.location || 'Indore, India',
    year: legacy.year || (cms.createdAt ? new Date(cms.createdAt).getFullYear().toString() : '2026'),
    category,
    categoryLabel: legacy.categoryLabel || categoryLabels[category] || 'Web Application',
    description: cms.shortDescription || cms.description || '',
    longDescription: cms.description || cms.shortDescription || '',
    tags: tags.length > 0 ? tags : ['Full-Stack', 'TypeScript', 'Next.js'],
    metrics:
      Array.isArray(legacy.metrics) && legacy.metrics.length > 0
        ? legacy.metrics
        : [
            { label: 'Timeline', value: cms.duration || 'Sprint' },
            { label: 'Category', value: categoryLabels[category] || 'Custom' },
          ],
    deliverables:
      Array.isArray(legacy.deliverables) && legacy.deliverables.length > 0
        ? legacy.deliverables
        : ['Full-Stack Architecture', 'Responsive UI & Polish'],
    liveUrl: cms.liveUrl || undefined,
    githubUrl: cms.githubUrl || undefined,
    accentColor: legacy.accentColor || '#9bf35a',
    featured: !!cms.featured,
    coverImage: cms.coverImage || (cms.images && cms.images[0]?.url) || undefined,
    imagePlaceholder: legacy.imagePlaceholder || {
      badge: `${categoryLabels[category]} • Live`,
      headline: cms.title,
      gradientFrom: '#151719',
      gradientTo: '#0b0c0e',
    },
  };
}

function mapCmsClientToClientMark(c: CmsClient): ClientMark {
  return {
    name: c.name,
    city: 'Global',
    country: 'International',
    category: c.description || 'Client Partner',
  };
}

function mapCmsTestimonialToClientReview(t: CmsTestimonial): ClientReview {
  return {
    id: t.id,
    clientName: t.clientName,
    company: t.company || t.clientName,
    rating: t.rating ?? 5.0,
    serviceTag: t.clientDesignation || 'Client Review',
    quote: t.content,
  };
}

function mapCmsExperienceToFrontend(exp: CmsExperience): ExperienceItem {
  const highlights = exp.description
    ? exp.description
        .split('\n')
        .map((l) => l.replace(/^[-*•]\s*/, '').trim())
        .filter(Boolean)
    : [];
  const technologies = exp.technologies
    ? exp.technologies.split(',').map((t) => t.trim()).filter(Boolean)
    : [];

  const startYear = exp.startDate ? new Date(exp.startDate).getFullYear() : '2024';
  const endYear = exp.current
    ? 'Present'
    : exp.endDate
      ? new Date(exp.endDate).getFullYear()
      : '2025';

  return {
    id: exp.id,
    period: `${startYear} – ${endYear}`,
    role: exp.title,
    company: exp.company,
    location: 'Indore, MP, India',
    type: exp.employmentType || 'Full-Time',
    description: exp.description || '',
    highlights:
      highlights.length > 0 ? highlights : [exp.description || 'Full-stack engineering.'],
    technologies: technologies.length > 0 ? technologies : ['Full-Stack', 'TypeScript'],
  };
}

/**
 * Fetches live portfolio data from MongoDB (with optional Sanity override and static fallback).
 * Shared by Server Components (src/app/page.tsx) and GET /api/portfolio.
 */
async function fetchPortfolioDataUncached(): Promise<PortfolioDataPayload> {
  try {
    let sanityProjects: Project[] | null = null;
    let sanityProfile: UserProfile | null = null;
    let sanityClients: ClientMark[] | null = null;
    let sanityTestimonials: ClientReview[] | null = null;
    let sanityExperiences: ExperienceItem[] | null = null;

    if (isSanityConfigured() && process.env.ENABLE_SANITY === 'true') {
      try {
        const [sProj, sProf, sClients, sTestim, sExp] = await Promise.all([
          sanityFetch<SanityProject[]>(SANITY_PROJECTS_QUERY),
          sanityFetch<SanityProfile>(SANITY_PROFILE_QUERY),
          sanityFetch<SanityClient[]>(SANITY_CLIENTS_QUERY),
          sanityFetch<SanityTestimonial[]>(SANITY_TESTIMONIALS_QUERY),
          sanityFetch<SanityExperience[]>(SANITY_EXPERIENCE_QUERY),
        ]);

        if (sProj && sProj.length > 0) sanityProjects = sProj.map(mapSanityProjectToFrontend);
        if (sProf) sanityProfile = mapSanityProfileToFrontend(sProf);
        if (sClients && sClients.length > 0) sanityClients = sClients.map(mapSanityClientToFrontend);
        if (sTestim && sTestim.length > 0)
          sanityTestimonials = sTestim.map(mapSanityTestimonialToFrontend);
        if (sExp && sExp.length > 0) sanityExperiences = sExp.map(mapSanityExperienceToFrontend);
      } catch (sanityErr: unknown) {
        console.warn('[PortfolioData] Sanity fetch error, falling back to MongoDB:', sanityErr);
      }
    }

    const [
      rawProjects,
      rawServices,
      rawClients,
      rawTestimonials,
      rawProfile,
      rawExperiences,
      rawSettings,
    ] = await Promise.all([
      getPublishedProjects().catch(() => [] as CmsProject[]),
      getActiveServices().catch(() => [] as CmsService[]),
      getActiveClients().catch(() => [] as CmsClient[]),
      getPublishedTestimonials().catch(() => [] as CmsTestimonial[]),
      getProfile().catch(() => null as CmsProfile | null),
      listExperience().catch(() => [] as CmsExperience[]),
      listSiteSettings().catch(() => [] as CmsSiteSetting[]),
    ]);

    const projects: Project[] =
      rawProjects.length > 0
        ? rawProjects.map(mapCmsProjectToFrontendProject)
        : sanityProjects && sanityProjects.length > 0
          ? sanityProjects
          : PROJECTS;

    const clients: ClientMark[] =
      rawClients.length > 0
        ? rawClients.map(mapCmsClientToClientMark)
        : sanityClients && sanityClients.length > 0
          ? sanityClients
          : CLIENT_MARKS;

    const testimonials: ClientReview[] =
      rawTestimonials.length > 0
        ? rawTestimonials.map(mapCmsTestimonialToClientReview)
        : sanityTestimonials && sanityTestimonials.length > 0
          ? sanityTestimonials
          : CLIENT_REVIEWS;

    const profile: UserProfile = rawProfile
      ? {
          name: rawProfile.name || USER_PROFILE.name,
          role: rawProfile.headline || USER_PROFILE.role,
          location: rawProfile.location || USER_PROFILE.location,
          email: rawProfile.email || USER_PROFILE.email,
          phone: USER_PROFILE.phone,
          github: USER_PROFILE.github,
          linkedin: USER_PROFILE.linkedin,
          summary: rawProfile.introduction || rawProfile.biography || USER_PROFILE.summary,
        }
      : sanityProfile || USER_PROFILE;

    const experiences: ExperienceItem[] =
      rawExperiences.length > 0
        ? rawExperiences.map(mapCmsExperienceToFrontend)
        : sanityExperiences && sanityExperiences.length > 0
          ? sanityExperiences
          : WORK_EXPERIENCE;

    const settingsRecord: Record<string, string> = {};
    for (const s of rawSettings) {
      if (s.key && s.value) {
        settingsRecord[s.key] = s.value;
      }
    }

    return {
      projects,
      services: rawServices.length > 0 ? rawServices : SERVICES,
      clients,
      testimonials,
      profile,
      experiences,
      settings: settingsRecord,
    };
  } catch (error: unknown) {
    console.error('[PortfolioData] Critical error, falling back to static data:', error);
    return {
      projects: PROJECTS,
      services: SERVICES,
      clients: CLIENT_MARKS,
      testimonials: CLIENT_REVIEWS,
      profile: USER_PROFILE,
      experiences: WORK_EXPERIENCE,
      settings: {},
    };
  }
}

export const getPortfolioData = unstable_cache(
  fetchPortfolioDataUncached,
  ['portfolio-data'],
  { revalidate: 3600, tags: ['portfolio-data'] }
);
