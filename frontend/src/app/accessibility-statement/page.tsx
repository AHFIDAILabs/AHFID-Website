import { LegalPage, legalMetadata } from '@/components/LegalPage';

export const generateMetadata = () => legalMetadata('accessibility-statement', 'Accessibility statement');
export default function Page() { return <LegalPage slug="accessibility-statement" title="Accessibility statement" />; }
