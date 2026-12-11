'use client';

import { AlertCircle, ExternalLink, Loader2, Quote, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api';
import type { Citation } from '@/types';

export function CitationPanel({
  citations,
  activeIndex,
  onSelect,
  onClose,
}: {
  citations: Citation[];
  activeIndex: number;
  onSelect: (index: number) => void;
  onClose: () => void;
}) {
  const [opening, setOpening] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function openPage(c: Citation) {
    setError(null);
    setOpening(c.chunkId);
    // open the tab synchronously so popup blockers allow it, then point it at the signed URL
    const tab = window.open('', '_blank');
    try {
      const { url } = await api.getDocumentUrl(c.documentId);
      if (tab) {
        tab.opener = null;
        tab.location.href = `${url}#page=${c.pageNumber}`;
      }
    } catch (e) {
      tab?.close();
      setError((e as Error).message);
    } finally {
      setOpening(null);
    }
  }

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Quote className="h-4 w-4" /> Sources
          <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium">{citations.length}</span>
        </h2>
        <button onClick={onClose} className="rounded-md p-1 hover:bg-accent" aria-label="Close sources">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-md bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
          </div>
        )}
        {citations.map((c, i) => (
          <div
            key={c.chunkId}
            onClick={() => onSelect(i)}
            className={cn(
              'cursor-pointer rounded-lg border p-3 transition-colors',
              i === activeIndex ? 'border-primary/40 bg-accent' : 'hover:bg-accent/40',
            )}
          >
            <p className="truncate text-sm font-medium" title={c.sourceDocument}>
              {c.sourceDocument}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">Page {c.pageNumber}</p>
            <p className="mt-2 border-l-2 border-primary/30 pl-3 text-xs leading-relaxed text-muted-foreground">{c.excerpt}</p>
            <Button
              size="sm"
              variant="outline"
              className="mt-3"
              disabled={opening === c.chunkId}
              onClick={(e) => {
                e.stopPropagation();
                void openPage(c);
              }}
            >
              {opening === c.chunkId ? <Loader2 className="h-3 w-3 animate-spin" /> : <ExternalLink className="h-3 w-3" />}
              Open page {c.pageNumber}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
