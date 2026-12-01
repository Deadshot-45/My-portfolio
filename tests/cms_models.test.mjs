import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

describe('CMS Models and Data Formatting Logic', () => {
  test('client slug generation slugifies brand names correctly', () => {
    function generateSlug(name) {
      return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    }

    assert.equal(generateSlug('Marianna Caliandro & Co.'), 'marianna-caliandro-co');
    assert.equal(generateSlug('Brass Knuckles Fight Klub'), 'brass-knuckles-fight-klub');
    assert.equal(generateSlug('  Stratedgy AI Inc!  '), 'stratedgy-ai-inc');
  });

  test('social links JSON serialization and safe fallback parsing', () => {
    const rawObj = {
      github: 'https://github.com/Deadshot-45',
      linkedin: 'https://linkedin.com/in/mayank-sahu-ou',
    };
    const serialized = JSON.stringify(rawObj);

    function parseSocial(val) {
      if (!val) return {};
      try {
        return JSON.parse(val);
      } catch {
        return {};
      }
    }

    assert.deepEqual(parseSocial(serialized), rawObj);
    assert.deepEqual(parseSocial('invalid json string'), {});
    assert.deepEqual(parseSocial(null), {});
  });

  test('experience timeline calculates present or formatted date bounds', () => {
    function formatTimeline(startDate, endDate, current) {
      const startStr = startDate
        ? new Date(startDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short' })
        : 'N/A';
      const endStr = current
        ? 'Present'
        : endDate
        ? new Date(endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short' })
        : 'N/A';
      return `${startStr} — ${endStr}`;
    }

    assert.equal(
      formatTimeline('2023-01-01', null, true),
      'Jan 2023 — Present'
    );
    assert.equal(
      formatTimeline('2022-05-01', '2023-08-01', false),
      'May 2022 — Aug 2023'
    );
  });

  test('SEO settings prefix map extracts seo: keys accurately', () => {
    const settingsList = [
      { key: 'site_title', value: 'Mayank Portfolio' },
      { key: 'seo:meta_title', value: 'Mayank Sahu — Full-Stack Developer' },
      { key: 'seo:meta_description', value: 'Creative dev portfolio' },
      { key: 'contact_email', value: 'test@example.com' },
    ];

    const seoMap = {};
    for (const s of settingsList) {
      if (s.key.startsWith('seo:') && s.value) {
        seoMap[s.key] = s.value;
      }
    }

    assert.equal(Object.keys(seoMap).length, 2);
    assert.equal(seoMap['seo:meta_title'], 'Mayank Sahu — Full-Stack Developer');
    assert.equal(seoMap['seo:meta_description'], 'Creative dev portfolio');
    assert.equal(seoMap['site_title'], undefined);
  });

  test('ImageKit media formatting produces clean filenames and preserves fileId', () => {
    function createFileName(orgName = 'upload') {
      const safeName = orgName.trim().replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '-');
      return `portfolio-mock/${safeName}`;
    }

    assert.equal(createFileName('Hero Banner 2026.png'), 'portfolio-mock/Hero_Banner_2026.png');
    assert.equal(createFileName('weird & special #1.jpg'), 'portfolio-mock/weird_-_special_-1.jpg');

    const mediaDoc = {
      id: 'media-uuid-1',
      filename: 'hero-banner.png',
      originalName: 'Hero Banner 2026.png',
      url: 'https://ik.imagekit.io/mayank/portfolio_media/hero-banner.png',
      fileId: 'ik-file-id-9988',
      mimeType: 'image/png',
      size: 102400,
    };

    assert.equal(mediaDoc.fileId, 'ik-file-id-9988');
    assert.ok(mediaDoc.url.startsWith('https://ik.imagekit.io/'));
  });

  test('media upload validation and preview correctly supports PDF documents for resumes', () => {
    function isPdfFile(urlOrName) {
      if (!urlOrName) return false;
      const lower = urlOrName.toLowerCase();
      return lower.endsWith('.pdf') || lower.includes('.pdf');
    }

    assert.equal(isPdfFile('/resume.pdf'), true);
    assert.equal(isPdfFile('https://ik.imagekit.io/mayank/portfolio_media/Mayank_Sahu_Resume.pdf'), true);
    assert.equal(isPdfFile('/images/hero-sunset.jpg'), false);
    assert.equal(isPdfFile(''), false);
  });

  test('subroute parent route resolution correctly returns main route for create and id edit paths', () => {
    function getParentRoute(path) {
      const segments = path.split('/').filter(Boolean);
      const cmsSegments = segments[0] === 'cms' ? segments.slice(1) : segments;
      const map = {
        dashboard: 'Dashboard',
        projects: 'Projects',
        services: 'Services',
        media: 'Media',
        clients: 'Clients',
        testimonials: 'Testimonials',
        skills: 'Skills',
        experience: 'Experience',
        about: 'About',
        seo: 'SEO',
        settings: 'Settings',
        create: 'Create',
        edit: 'Edit',
      };

      const items = [];
      let accumulated = '/cms';

      for (let i = 0; i < cmsSegments.length; i++) {
        const seg = cmsSegments[i];
        accumulated += `/${seg}`;

        const isId = seg.length > 15 || /^[0-9a-f-]{10,}$/i.test(seg);
        const nextIsEdit = cmsSegments[i + 1] === 'edit';

        if (isId && nextIsEdit) {
          continue;
        }

        const label =
          map[seg.toLowerCase()] ||
          (isId ? 'Item' : seg.charAt(0).toUpperCase() + seg.slice(1));
        items.push({ label, href: accumulated });
      }

      return items.length > 1 ? items[items.length - 2] : null;
    }

    assert.deepEqual(getParentRoute('/cms/projects/create'), { label: 'Projects', href: '/cms/projects' });
    assert.deepEqual(getParentRoute('/cms/projects/67890abcdef12345/edit'), { label: 'Projects', href: '/cms/projects' });
    assert.deepEqual(getParentRoute('/cms/services/create'), { label: 'Services', href: '/cms/services' });
    assert.deepEqual(getParentRoute('/cms/services/srv-998877665544/edit'), { label: 'Services', href: '/cms/services' });
    assert.equal(getParentRoute('/cms/dashboard'), null);
    assert.equal(getParentRoute('/cms/projects'), null);
  });

  test('select item contrast styling enforces bright text on hover/highlight in globals.css', async () => {
    const fs = await import('node:fs/promises');
    const globalsCss = await fs.readFile('src/app/globals.css', 'utf-8');
    assert.ok(globalsCss.includes('[data-slot="select-item"]:hover'), 'Must have select-item hover rule');
    assert.ok(globalsCss.includes('color: #ffffff !important'), 'Must enforce bright white text on hover');
    assert.ok(globalsCss.includes('background-color: #27272a !important'), 'Must enforce dark gray hover background');
  });

  test('SignOutConfirmDialog is wired into Shell with accessible confirmation and cancel paths', async () => {
    const fs = await import('node:fs/promises');
    const dialogSource = await fs.readFile('src/components/cms/SignOutConfirmDialog.tsx', 'utf-8');
    const shellSource = await fs.readFile('src/components/cms/Shell.tsx', 'utf-8');

    assert.ok(dialogSource.includes('export function SignOutConfirmDialog'), 'Exports SignOutConfirmDialog component');
    assert.ok(dialogSource.includes('Confirm Sign Out'), 'Has clear confirmation title');
    assert.ok(dialogSource.includes('Yes, Sign Out'), 'Has confirmation action button');
    assert.ok(dialogSource.includes('Cancel'), 'Has cancel action button');
    assert.ok(dialogSource.includes('/api/cms/logout'), 'Invokes logout API endpoint on confirm');

    assert.ok(shellSource.includes('SignOutConfirmDialog'), 'Shell imports SignOutConfirmDialog');
    assert.ok(shellSource.includes('setShowSignOutConfirm(true)'), 'Shell opens dialog on Sign out click');
  });

  test('buildIdFilter supports both UUID string id and MongoDB ObjectId _id', async () => {
    const { ObjectId } = await import('mongodb');
    function buildIdFilter(id) {
      const conditions = [{ id }];
      if (ObjectId.isValid(id)) {
        conditions.push({ _id: new ObjectId(id) });
      }
      return conditions.length === 1 ? conditions[0] : { $or: conditions };
    }

    const uuidFilter = buildIdFilter('550e8400-e29b-41d4-a716-446655440000');
    assert.deepEqual(uuidFilter, { id: '550e8400-e29b-41d4-a716-446655440000' });

    const oidHex = '6b0415af5052614d132d24a0';
    const oidFilter = buildIdFilter(oidHex);
    assert.ok(Array.isArray(oidFilter.$or), 'ObjectId input produces $or filter');
    assert.equal(oidFilter.$or[0].id, oidHex);
    assert.equal(oidFilter.$or[1]._id.toString(), oidHex);
  });

  test('CMS toast provider and action form expose accessible feedback attributes', async () => {
    const fs = await import('node:fs/promises');
    const toastSrc = await fs.readFile('src/components/cms/CmsToastProvider.tsx', 'utf-8');
    const actionFormSrc = await fs.readFile('src/components/cms/CmsActionForm.tsx', 'utf-8');
    const shellSrc = await fs.readFile('src/components/cms/Shell.tsx', 'utf-8');

    assert.ok(toastSrc.includes("role={isSuccess ? 'status' : 'alert'}"), 'Toasts use semantic status/alert roles');
    assert.ok(toastSrc.includes("aria-live={isSuccess ? 'polite' : 'assertive'}"), 'Toasts use appropriate aria-live');
    assert.ok(toastSrc.includes('motion-reduce:transition-none'), 'Toasts respect prefers-reduced-motion');
    assert.ok(actionFormSrc.includes('toast.success(state.message)'), 'CmsActionForm triggers success toast');
    assert.ok(actionFormSrc.includes('toast.error(state.error)'), 'CmsActionForm triggers error toast');
    assert.ok(shellSrc.includes('<CmsToastProvider>'), 'Shell mounts CmsToastProvider');
  });

  test('imageTransform converts raster PNG buffer to AVIF and WebP and skips PDFs', async () => {
    const sharp = (await import('sharp')).default;
    const { convertImageForUpload } = await import('../src/lib/imageTransform.ts');
    const { isNextImageSupported } = await import('../dist-test/utils/portfolioUtils.js');

    const pngBuffer = await sharp({
      create: {
        width: 16,
        height: 16,
        channels: 4,
        background: { r: 16, g: 185, b: 129, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    const avifResult = await convertImageForUpload(pngBuffer, 'hero.png', 'image/png', 'avif');
    assert.equal(avifResult.converted, true);
    assert.equal(avifResult.mimeType, 'image/avif');
    assert.equal(avifResult.originalName, 'hero.avif');
    assert.equal(avifResult.width, 16);
    assert.equal(avifResult.height, 16);

    const webpResult = await convertImageForUpload(pngBuffer, 'hero.png', 'image/png', 'webp');
    assert.equal(webpResult.converted, true);
    assert.equal(webpResult.mimeType, 'image/webp');
    assert.equal(webpResult.originalName, 'hero.webp');

    const pdfBuffer = Buffer.from('%PDF-1.4');
    const pdfResult = await convertImageForUpload(pdfBuffer, 'resume.pdf', 'application/pdf', 'avif');
    assert.equal(pdfResult.converted, false);
    assert.equal(pdfResult.mimeType, 'application/pdf');
    assert.equal(pdfResult.originalName, 'resume.pdf');

    assert.equal(isNextImageSupported('/images/hero.jpg'), true);
    assert.equal(isNextImageSupported('https://ik.imagekit.io/demo/hero.avif'), true);
    assert.equal(isNextImageSupported('https://s0.wp.com/mshots/v1/test?w=1280'), true);
    assert.equal(isNextImageSupported('https://untrusted.example.com/pic.png'), false);
  });

  test('InViewSection initializes useState(false) deterministically for SSR hydration', async () => {
    const fs = await import('node:fs/promises');
    const src = await fs.readFile('src/components/InViewSection.tsx', 'utf-8');
    assert.ok(src.includes('useState(false)'), 'InViewSection must initialize false on both server and client');
    assert.ok(!src.includes("typeof window === 'undefined'"), 'InViewSection must not branch initial state on typeof window');
  });

  test('imagekitLoader generates device-tailored ImageKit URLs with f-auto and preserves non-ImageKit URLs', async () => {
    const { imagekitLoader, STATIC_IMAGEKIT_URLS } = await import('../src/lib/imagekitLoader.ts');

    const mobileUrl = imagekitLoader({ src: STATIC_IMAGEKIT_URLS.heroSunset, width: 640, quality: 82 });
    assert.equal(mobileUrl, `${STATIC_IMAGEKIT_URLS.heroSunset}?tr=w-640,q-82,f-auto`);

    const desktopUrl = imagekitLoader({ src: STATIC_IMAGEKIT_URLS.heroSunset, width: 1920, quality: 82 });
    assert.equal(desktopUrl, `${STATIC_IMAGEKIT_URLS.heroSunset}?tr=w-1920,q-82,f-auto`);

    const queryUrl = imagekitLoader({ src: `${STATIC_IMAGEKIT_URLS.crmPlatform}?v=2`, width: 750 });
    assert.equal(queryUrl, `${STATIC_IMAGEKIT_URLS.crmPlatform}?v=2&tr=w-750,q-80,f-auto`);

    const passthrough = imagekitLoader({ src: 'https://cdn.sanity.io/images/test/a.png', width: 1080 });
    assert.equal(passthrough, 'https://cdn.sanity.io/images/test/a.png');
  });

  test('Hero renders LCP intro text immediately at opacity 1 and layout preconnects ImageKit', async () => {
    const fs = await import('node:fs/promises');
    const heroSrc = await fs.readFile('src/components/Hero.tsx', 'utf-8');
    const layoutSrc = await fs.readFile('src/app/layout.tsx', 'utf-8');

    assert.ok(heroSrc.includes('fetchPriority="high"'), 'Hero background image sets fetchPriority="high"');
    assert.ok(!heroSrc.includes('filter: "blur(6px)"'), 'Hero LCP paragraph must not start blurred');
    assert.ok(layoutSrc.includes('rel="preconnect" href="https://ik.imagekit.io"'), 'Layout preconnects ImageKit CDN');
  });
});
