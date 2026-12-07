import { Suspense } from 'react';
import { EnquiryView } from './EnquiryView';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <EnquiryView />
    </Suspense>
  );
}
