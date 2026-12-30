import { Suspense } from 'react';
import CategoryClient from '../CategoryClient';
import PageLoader from '@/components/PageLoader';

export default function CategoryPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading groups…" />}>
      <CategoryClient />
    </Suspense>
  );
}
