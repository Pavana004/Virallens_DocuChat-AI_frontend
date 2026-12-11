'use client';

import { AlertCircle, CheckCircle2, FileText, Loader2, MessageSquare, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useDeleteDocument } from '@/hooks/use-documents';
import { formatBytes, formatDate } from '@/lib/utils';
import type { DocumentItem } from '@/types';

function StatusBadge({ doc }: { doc: DocumentItem }) {
  if (doc.status === 'processing') {
    return (
      <Badge variant="warning">
        <Loader2 className="h-3 w-3 animate-spin" /> Processing
      </Badge>
    );
  }
  if (doc.status === 'failed') {
    return (
      <Badge variant="destructive">
        <AlertCircle className="h-3 w-3" /> Failed
      </Badge>
    );
  }
  return (
    <Badge variant="success">
      <CheckCircle2 className="h-3 w-3" /> Ready
    </Badge>
  );
}

export function DocumentList({ documents, emptyText }: { documents: DocumentItem[]; emptyText?: string }) {
  const del = useDeleteDocument();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onDelete(doc: DocumentItem) {
    const ok = window.confirm(
      `Delete "${doc.fileName}"?\n\nThis permanently removes the file, its searchable content and all chats about it.`,
    );
    if (!ok) return;
    setError(null);
    setDeletingId(doc.id);
    try {
      await del.mutateAsync(doc.id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDeletingId(null);
    }
  }

  if (documents.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-background px-6 py-12 text-center text-sm text-muted-foreground">
        {emptyText ?? 'No documents yet. Upload a PDF to get started.'}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-md bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}
      <ul className="divide-y overflow-hidden rounded-xl border bg-background">
        {documents.map((doc) => (
          <li key={doc.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <FileText className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium" title={doc.fileName}>
                  {doc.fileName}
                  {doc.version > 1 && <span className="ml-2 text-xs font-normal text-muted-foreground">v{doc.version}</span>}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {doc.fileType.toUpperCase()} · {formatBytes(doc.fileSize)} · {formatDate(doc.createdAt)}
                  {doc.pageCount ? ` · ${doc.pageCount} pages` : ''}
                </p>
                {doc.status === 'failed' && doc.errorMessage && (
                  <p className="mt-1 text-xs text-destructive">{doc.errorMessage}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 sm:justify-end">
              <StatusBadge doc={doc} />
              {doc.status === 'ready' ? (
                <Button asChild size="sm" variant="secondary">
                  <Link href={`/chat/${doc.id}`}>
                    <MessageSquare className="h-3.5 w-3.5" /> Chat
                  </Link>
                </Button>
              ) : (
                <Button size="sm" variant="secondary" disabled>
                  <MessageSquare className="h-3.5 w-3.5" /> Chat
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive hover:bg-red-50 hover:text-destructive"
                disabled={deletingId === doc.id}
                onClick={() => onDelete(doc)}
                aria-label={`Delete ${doc.fileName}`}
              >
                {deletingId === doc.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">Delete</span>
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
