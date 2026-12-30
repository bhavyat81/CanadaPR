import { Suspense } from 'react';
import ChatClient from './ChatClient';
import PageLoader from '@/components/PageLoader';

export default function ChatPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading chat…" />}>
      <ChatClient />
    </Suspense>
  );
}
