'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import PageLoader from '@/components/PageLoader';
import { groupsHref } from '@/lib/navigation';
import { sectionForCategory } from '@/lib/streams';

function RedirectCategory() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const cat = searchParams.get('cat') || '';

  useEffect(() => {
    if (!cat) {
      router.replace('/groups/');
      return;
    }
    router.replace(groupsHref({ section: sectionForCategory(cat), cat }));
  }, [cat, router]);

  return <PageLoader label="Opening groups…" />;
}

export default function CategoryPage() {
  return (
    <Suspense fallback={<PageLoader label="Opening groups…" />}>
      <RedirectCategory />
    </Suspense>
  );
}
