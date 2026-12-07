import { Section, PageHeader } from '@/components/ui';
import { PartnerWall } from '@/components/PartnerWall';
import { getPartners } from '@/lib/api';
import { pageMeta } from '@/lib/utils';

export const metadata = pageMeta({ title: 'Our partners', description: 'Clients, funders and programme partners AHFID has worked with.', path: '/who-we-are/our-partners/' });

export default async function PartnersPage() {
  const partners = await getPartners();
  return (
    <>
      <PageHeader eyebrow="Who we are" title="Our partners" intro="The organisations whose programmes we have supported, the funders behind them, and the institutions we work with on programmes and research." crumbs={[{ label: 'Home', href: '/' }, { label: 'Who we are', href: '/who-we-are/' }, { label: 'Our partners' }]} />
      <Section tone="charcoal" lg>
        <PartnerWall partners={partners} />
      </Section>
    </>
  );
}
