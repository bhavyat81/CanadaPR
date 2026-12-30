import { Suspense } from 'react';
import PageLoader from '@/components/PageLoader';
import ThreadClient from './ThreadClient';

export default function ThreadPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading chat…" />}>
      <ThreadClient />
    </Suspense>
  );
}
