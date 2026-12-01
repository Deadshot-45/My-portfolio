import { getPortfolioData } from '@/lib/portfolioDataServer';
import { HomeClient } from '@/components/HomeClient';

export const revalidate = 3600;

export default async function Home() {
  const data = await getPortfolioData();

  return (
    <HomeClient
      initialData={{
        projects: data.projects,
        clients: data.clients,
        testimonials: data.testimonials,
        profile: data.profile,
        experiences: data.experiences,
      }}
    />
  );
}
