import { Suspense } from 'react';
import DmClient from './DmClient';
import PageLoader from '@/components/PageLoader';

export default function DmPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading messages…" />}>
      <DmClient />
    </Suspense>
  );
}
