import Link from 'next/link';
import { Container } from '@/components/ui';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <Container className="section-lg">
      <p className="t-eyebrow mb-3">Error 404</p>
      <h1 className="t-page max-w-2xl">We could not find that page</h1>
      <p className="t-lead mt-4 max-w-xl text-muted">The address may have changed, or the page may have been removed. Try one of these instead.</p>
      <ul className="mt-8 flex flex-wrap gap-3">
        <li><Link href="/" className="btn btn-primary">Home</Link></li>
        <li><Link href="/our-work/" className="btn btn-secondary">Our work</Link></li>
        <li><Link href="/search/" className="btn btn-secondary">Search</Link></li>
        <li><Link href="/get-involved/general-enquiries/" className="btn btn-secondary">Contact us</Link></li>
      </ul>
    </Container>
  );
}
