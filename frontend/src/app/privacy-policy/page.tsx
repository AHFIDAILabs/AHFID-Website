import { LegalPage, legalMetadata } from '@/components/LegalPage';

export const generateMetadata = () => legalMetadata('privacy-policy', 'Privacy policy');
export default function Page() { return <LegalPage slug="privacy-policy" title="Privacy policy" />; }
