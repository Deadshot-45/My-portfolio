import type { Metadata } from "next";
import {
  Plus_Jakarta_Sans,
  Space_Grotesk,
  Space_Mono,
  JetBrains_Mono,
} from "next/font/google";
import NextTopLoader from "nextjs-toploader";
import "./globals.css";
import { seoConfig, getSiteUrl, isProductionEnvironment } from "@/lib/seo";
import { getSeoSettings } from "@/lib/cms/settings";
import { STATIC_IMAGEKIT_URLS } from "@/lib/imagekitLoader";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-space-mono",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const siteUrl = getSiteUrl();

export async function generateMetadata(): Promise<Metadata> {
  const isProduction = isProductionEnvironment();

  let cmsTitle = `${seoConfig.name} | ${seoConfig.role}`;
  let cmsDesc = seoConfig.description;
  let cmsKeywords = seoConfig.keywords;
  let cmsOgImage: string = STATIC_IMAGEKIT_URLS.heroSunset;
  let cmsCanonical = siteUrl;

  try {
    const rawSettings = await getSeoSettings();
    const map: Record<string, string> = {};
    for (const s of rawSettings) {
      if (s.value) map[s.key] = s.value;
    }
    if (map['seo:meta_title']) cmsTitle = map['seo:meta_title'];
    if (map['seo:meta_description']) cmsDesc = map['seo:meta_description'];
    if (map['seo:keywords']) cmsKeywords = map['seo:keywords'].split(',').map((k) => k.trim()).filter(Boolean);
    if (map['seo:og_image']) {
      cmsOgImage = map['seo:og_image'].startsWith('http')
        ? map['seo:og_image']
        : `${siteUrl}${map['seo:og_image'].startsWith('/') ? '' : '/'}${map['seo:og_image']}`;
    }
    if (map['seo:canonical_url']) cmsCanonical = map['seo:canonical_url'];
  } catch {
    // Safe fallback to static seoConfig during cold starts or build time
  }

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: cmsTitle,
      template: `%s | ${seoConfig.name}`,
    },
    description: cmsDesc,
    authors: [{ name: seoConfig.name, url: siteUrl }],
    creator: seoConfig.name,
    publisher: seoConfig.name,
    keywords: cmsKeywords,
    robots: isProduction
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        }
      : {
          index: false,
          follow: false,
          nocache: true,
        },
    openGraph: {
      type: "website",
      locale: "en_US",
      url: cmsCanonical,
      siteName: `${seoConfig.name} Portfolio`,
      title: cmsTitle,
      description: cmsDesc,
      images: [
        {
          url: cmsOgImage,
          width: 1200,
          height: 630,
          alt: `${seoConfig.name} — ${seoConfig.role}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: cmsTitle,
      description: cmsDesc,
      images: [cmsOgImage],
      creator: "@Deadshot_45",
    },
    alternates: {
      canonical: cmsCanonical,
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${siteUrl}/#person`,
    name: seoConfig.name,
    alternateName: [seoConfig.shortName, "Deadshot-45"],
    jobTitle: seoConfig.role,
    description: seoConfig.description,
    url: siteUrl,
    image: STATIC_IMAGEKIT_URLS.heroSunset,
    email: `mailto:${seoConfig.email}`,
    telephone: seoConfig.phone,
    sameAs: [
      seoConfig.socials.github,
      seoConfig.socials.linkedin,
      seoConfig.socials.twitter,
    ].filter(Boolean),
    address: {
      "@type": "PostalAddress",
      addressLocality: seoConfig.location.city,
      addressRegion: seoConfig.location.state,
      addressCountry: seoConfig.location.countryCode,
    },
    knowsAbout: seoConfig.skills,
    mainEntityOfPage: {
      "@type": "ProfilePage",
      "@id": `${siteUrl}/#profilepage`,
    },
  };

  return (
    <html
      lang="en"
      className={`dark ${plusJakarta.variable} ${spaceGrotesk.variable} ${spaceMono.variable} ${jetbrainsMono.variable}`}
      data-scroll-behavior="smooth"
    >
      <head>
        <link rel="preconnect" href="https://ik.imagekit.io" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://ik.imagekit.io" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
      </head>
      <body className="dark antialiased selection:bg-emerald-500/20 selection:text-emerald-300">
        <NextTopLoader
          color="#9bf35a"
          initialPosition={0.08}
          crawlSpeed={200}
          height={3}
          crawl={true}
          showSpinner={false}
          easing="ease"
          speed={200}
          shadow="0 0 10px #9bf35a,0 0 5px #9bf35a"
        />
        {children}
      </body>
    </html>
  );
}
