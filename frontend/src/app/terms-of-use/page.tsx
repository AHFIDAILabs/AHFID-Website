import { LegalPage, legalMetadata } from '@/components/LegalPage';

export const generateMetadata = () => legalMetadata('terms-of-use', 'Terms of use');
export default function Page() { return <LegalPage slug="terms-of-use" title="Terms of use" />; }
