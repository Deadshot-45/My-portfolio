'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Navbar } from './Navbar';
import { Hero } from './Hero';
import { InViewSection } from './InViewSection';
import {
  Project,
  SkyMode,
  ClientMark,
  ClientReview,
  UserProfile,
  ExperienceItem,
} from '../types/index';

const ServicesIntro = dynamic(
  () => import('./ServicesIntro').then((m) => m.ServicesIntro),
  { ssr: false }
);

const WhyCustom = dynamic(
  () => import('./WhyCustom').then((m) => m.WhyCustom),
  { ssr: false }
);

const SelectedWork = dynamic(
  () => import('./SelectedWork').then((m) => m.SelectedWork),
  { ssr: false }
);

const ClientsSection = dynamic(
  () => import('./ClientsSection').then((m) => m.ClientsSection),
  { ssr: false }
);

const ProcessSection = dynamic(
  () => import('./ProcessSection').then((m) => m.ProcessSection),
  { ssr: false }
);

const ExperienceSection = dynamic(
  () => import('./ExperienceSection').then((m) => m.ExperienceSection),
  { ssr: false }
);

const LaptopShowcase = dynamic(
  () => import('./LaptopShowcase').then((m) => m.LaptopShowcase),
  { ssr: false }
);

const Footer = dynamic(
  () => import('./Footer').then((m) => m.Footer),
  { ssr: false }
);

const InquiryModal = dynamic(
  () => import('./InquiryModal').then((m) => m.InquiryModal),
  { ssr: false }
);

const ProjectDetailModal = dynamic(
  () => import('./ProjectDetailModal').then((m) => m.ProjectDetailModal),
  { ssr: false }
);

export interface HomeClientPayload {
  projects: Project[];
  clients: ClientMark[];
  testimonials: ClientReview[];
  profile: UserProfile;
  experiences: ExperienceItem[];
}

export function HomeClient({ initialData }: { initialData: HomeClientPayload }) {
  const [skyMode, setSkyMode] = useState<SkyMode>('sunset');
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [inquiryDefaultTitle, setInquiryDefaultTitle] = useState<string>('');

  useEffect(() => {
    document.documentElement.setAttribute('data-sky', skyMode);
  }, [skyMode]);

  const handleOpenInquiry = (defaultTitle?: string) => {
    setInquiryDefaultTitle(defaultTitle || '');
    setIsInquiryOpen(true);
  };

  return (
    <div
      data-sky={skyMode}
      className="relative min-h-screen bg-[#07070a] text-white selection:bg-[#9bf35a] selection:text-black font-sans"
    >
      {/* 1. Header / Navbar - Always loaded immediately */}
      <Navbar
        onOpenInquiry={() => handleOpenInquiry()}
        skyMode={skyMode}
        onSkyModeChange={setSkyMode}
      />

      <main id="main-content" className="relative">
        {/* 2. Hero Section - Always loaded immediately above the fold */}
        <Hero
          onOpenInquiry={() => handleOpenInquiry()}
          skyMode={skyMode}
          onSkyModeChange={setSkyMode}
          profile={initialData.profile}
        />

        {/* 3. Services Overview - Rendered on demand when nearing viewport */}
        <InViewSection id="services-intro" minHeight="360px">
          <ServicesIntro />
        </InViewSection>

        {/* 4. Why Custom: Editorial Value & Live Testimonials */}
        <InViewSection id="why" minHeight="520px">
          <WhyCustom testimonials={initialData.testimonials} />
        </InViewSection>

        {/* 5. Selected Work: Live Projects from MongoDB / CMS */}
        <InViewSection id="work" minHeight="720px">
          <SelectedWork
            onSelectProject={setSelectedProject}
            projects={initialData.projects}
          />
        </InViewSection>

        {/* 6. Clients & Offerings: Client Ticker & Capability Matrix */}
        <InViewSection id="clients" minHeight="480px">
          <ClientsSection
            onSelectService={(serviceName) => handleOpenInquiry(serviceName)}
            clients={initialData.clients}
          />
        </InViewSection>

        {/* 7. Working Process: 4-Step Sprint Framework */}
        <InViewSection id="process" minHeight="520px">
          <ProcessSection />
        </InViewSection>

        {/* 8. Work Experience & Engineering Track Record */}
        <InViewSection id="experience" minHeight="560px">
          <ExperienceSection
            theme="dark"
            experiences={initialData.experiences}
          />
        </InViewSection>

        {/* 9. Interactive 3D Laptop Showcase */}
        <InViewSection id="showcase" minHeight="90svh">
          <LaptopShowcase />
        </InViewSection>

        {/* 10. Footer & Direct Contact Form Trigger */}
        <InViewSection id="contact" minHeight="420px">
          <Footer
            onOpenInquiry={() => handleOpenInquiry()}
            profile={initialData.profile}
          />
        </InViewSection>
      </main>

      {/* Interactive Modals - Code split and mounted strictly on demand when opened */}
      {isInquiryOpen && (
        <InquiryModal
          isOpen={isInquiryOpen}
          onClose={() => setIsInquiryOpen(false)}
          defaultProjectTitle={inquiryDefaultTitle}
          theme="dark"
        />
      )}

      {selectedProject && (
        <ProjectDetailModal
          project={selectedProject}
          onClose={() => setSelectedProject(null)}
          onStartSimilar={(title) => handleOpenInquiry(`Similar to ${title}`)}
          theme="dark"
        />
      )}
    </div>
  );
}
