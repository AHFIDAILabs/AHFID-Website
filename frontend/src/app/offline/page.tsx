import { Container } from '@/components/ui';
import { CachedPages } from '@/components/CachedPages';

export const metadata = { title: 'Offline', robots: { index: false, follow: false } };

export default function OfflinePage() {
  return (
    <Container className="section-lg">
      <p className="t-eyebrow mb-3">No connection</p>
      <h1 className="t-page max-w-2xl">You appear to be offline</h1>
      <p className="t-lead mt-4 max-w-2xl text-muted">
        This page is not saved on your device, and the network is not available right now. Pages you have already opened still work.
      </p>
      <p className="mt-4 max-w-2xl">
        Forms need a connection. The enquiry and newsletter forms cannot send anything until you are back online, and nothing is queued for later.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href="" className="btn btn-primary">Try again</a>
      </div>
      <CachedPages />
    </Container>
  );
}
