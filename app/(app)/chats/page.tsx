'use client';

import { useQuery } from '@tanstack/react-query';
import { Loader2, MessageSquare } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/utils';

export default function ChatsPage() {
  const { data, isLoading, error } = useQuery({ queryKey: ['conversations'], queryFn: api.listConversations });

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Recent Chats</h1>
        <p className="mt-1 text-sm text-muted-foreground">Pick up where you left off.</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{(error as Error).message}</p>
      ) : !data || data.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-background px-6 py-12 text-center text-sm text-muted-foreground">
          No conversations yet. Open a document and ask a question.
        </div>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-background">
          {data.map((c) => (
            <li key={c.id}>
              <Link
                href={`/chat/${c.documentId}?c=${c.id}`}
                className="flex items-center gap-3 p-4 transition-colors hover:bg-accent/40"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{c.documentName}</p>
                  <p className="text-xs text-muted-foreground">Started {formatDate(c.createdAt)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
