'use client';

import { Loader2 } from 'lucide-react';
import { useParams, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { ChatView } from '@/components/chat-view';

function ChatPageInner() {
  const params = useParams<{ documentId: string }>();
  const search = useSearchParams();
  const conversationId = search.get('c');
  // key resets the chat state when the user switches documents or opens another conversation
  return <ChatView key={`${params.documentId}:${conversationId ?? 'new'}`} documentId={params.documentId} initialConversationId={conversationId} />;
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <ChatPageInner />
    </Suspense>
  );
}
