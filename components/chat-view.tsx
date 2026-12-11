'use client';

import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowUp, Bot, FileText, Loader2, Quote, User } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CitationPanel } from '@/components/citation-panel';
import { Button } from '@/components/ui/button';
import { useDocuments } from '@/hooks/use-documents';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { ChatMessage, Citation } from '@/types';

const NOT_FOUND = "I couldn't find sufficient information in your uploaded documents.";

export function ChatView({ documentId, initialConversationId }: { documentId: string; initialConversationId: string | null }) {
  const router = useRouter();
  const { data: docs } = useDocuments();
  const readyDocs = useMemo(() => (docs ?? []).filter((d) => d.status === 'ready'), [docs]);
  const currentDoc = docs?.find((d) => d.id === documentId);

  const [conversationId, setConversationId] = useState<string | null>(initialConversationId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [panel, setPanel] = useState<{ messageId: string; index: number } | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Load history when opening an existing conversation.
  const history = useQuery({
    queryKey: ['conversation', initialConversationId],
    queryFn: () => api.getConversation(initialConversationId!),
    enabled: !!initialConversationId,
    staleTime: Infinity,
  });
  useEffect(() => {
    if (history.data) setMessages(history.data.messages);
  }, [history.data]);

  // Switching documents starts a fresh chat.
  useEffect(() => {
    if (!initialConversationId) {
      setMessages([]);
      setConversationId(null);
      setPanel(null);
    }
  }, [documentId, initialConversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const panelMessage = panel ? messages.find((m) => m.id === panel.messageId) : undefined;
  const panelCitations: Citation[] = panelMessage?.citations ?? [];

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const question = input.trim();
    if (!question || sending) return;

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', content: question, citations: [] };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await api.ask({ documentId, conversationId: conversationId ?? undefined, question });
      const reply: ChatMessage = { id: `a-${Date.now()}`, role: 'assistant', content: res.answer, citations: res.citations };
      setMessages((prev) => [...prev, reply]);
      if (!conversationId) {
        setConversationId(res.conversationId);
        // keep the URL shareable/resumable without remounting the page
        window.history.replaceState(null, '', `/chat/${documentId}?c=${res.conversationId}`);
      }
      if (res.citations.length > 0) setPanel({ messageId: reply.id, index: 0 });
      else setPanel(null);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: 'assistant', content: (err as Error).message, citations: [], isError: true },
      ]);
    } finally {
      setSending(false);
    }
  }

  const notReady = currentDoc && currentDoc.status !== 'ready';

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] lg:h-screen">
      {/* Left: documents (desktop) */}
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-background xl:flex">
        <div className="border-b px-4 py-3 text-sm font-semibold">Documents</div>
        <ul className="flex-1 space-y-1 overflow-y-auto p-2">
          {readyDocs.map((d) => (
            <li key={d.id}>
              <Link
                href={`/chat/${d.id}`}
                className={cn(
                  'flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors',
                  d.id === documentId ? 'bg-accent font-medium text-accent-foreground' : 'text-muted-foreground hover:bg-accent/50',
                )}
              >
                <FileText className="h-4 w-4 shrink-0" />
                <span className="truncate">{d.fileName}</span>
              </Link>
            </li>
          ))}
          {readyDocs.length === 0 && <li className="px-3 py-2 text-xs text-muted-foreground">No ready documents.</li>}
        </ul>
      </aside>

      {/* Center: conversation */}
      <section className="flex min-w-0 flex-1 flex-col bg-background">
        <div className="flex items-center gap-3 border-b px-4 py-3">
          <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
          {/* compact document switcher for screens without the left column */}
          <select
            className="min-w-0 flex-1 truncate rounded-md border-0 bg-transparent text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ring xl:hidden"
            value={documentId}
            onChange={(e) => router.push(`/chat/${e.target.value}`)}
            aria-label="Select document"
          >
            {!readyDocs.some((d) => d.id === documentId) && <option value={documentId}>{currentDoc?.fileName ?? 'Document'}</option>}
            {readyDocs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.fileName}
              </option>
            ))}
          </select>
          <p className="hidden min-w-0 flex-1 truncate text-sm font-medium xl:block">{currentDoc?.fileName ?? 'Document'}</p>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-6">
          {history.isLoading && (
            <div className="flex justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          )}
          {history.isError && (
            <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{(history.error as Error).message}</p>
          )}

          {!history.isLoading && messages.length === 0 && (
            <div className="mx-auto max-w-md pt-10 text-center">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Bot className="h-5 w-5" />
              </div>
              <h2 className="text-base font-semibold">Ask about {currentDoc?.fileName ?? 'this document'}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Answers come only from the document, with the page numbers that support them.
              </p>
            </div>
          )}

          {messages.map((m) => {
            const isUser = m.role === 'user';
            const notFound = !isUser && !m.isError && m.citations.length === 0 && m.content === NOT_FOUND;
            return (
              <div key={m.id} className={cn('flex animate-fade-in gap-3', isUser && 'flex-row-reverse')}>
                <div
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                    isUser ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground',
                  )}
                >
                  {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>
                <div className={cn('max-w-[85%] space-y-2', isUser && 'items-end')}>
                  <div
                    className={cn(
                      'whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
                      isUser && 'bg-primary text-primary-foreground',
                      !isUser && !m.isError && !notFound && 'bg-secondary',
                      notFound && 'border border-amber-200 bg-amber-50 text-amber-900',
                      m.isError && 'border border-red-200 bg-red-50 text-red-700',
                    )}
                  >
                    {m.isError && <AlertCircle className="mr-1.5 inline h-4 w-4 align-text-bottom" />}
                    {m.content}
                  </div>
                  {m.citations.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {m.citations.map((c, i) => (
                        <button
                          key={c.chunkId}
                          onClick={() => setPanel({ messageId: m.id, index: i })}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors hover:bg-accent',
                            panel?.messageId === m.id && panel.index === i && 'border-primary/40 bg-accent',
                          )}
                        >
                          <Quote className="h-3 w-3" />
                          <span className="max-w-[10rem] truncate">{c.sourceDocument}</span> · p.{c.pageNumber}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="flex gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary">
                <Bot className="h-4 w-4" />
              </div>
              <div className="flex items-center gap-1 rounded-2xl bg-secondary px-4 py-3" aria-label="Assistant is typing">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="h-1.5 w-1.5 animate-blink rounded-full bg-muted-foreground" style={{ animationDelay: `${i * 0.2}s` }} />
                ))}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={send} className="border-t p-3 sm:p-4">
          {notReady && (
            <p className="mb-2 text-xs text-amber-700">
              This document is {currentDoc?.status === 'processing' ? 'still processing' : 'not available'} - chat opens when it is ready.
            </p>
          )}
          <div className="mx-auto flex max-w-3xl items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
              rows={1}
              maxLength={1000}
              placeholder="Ask a question about this document…"
              disabled={!!notReady}
              className="max-h-32 min-h-[2.5rem] flex-1 resize-none rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            />
            <Button type="submit" size="icon" className="h-10 w-10" disabled={sending || !input.trim() || !!notReady} aria-label="Send">
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
            </Button>
          </div>
        </form>
      </section>

      {/* Right: citations (desktop column) */}
      {panel && panelCitations.length > 0 && (
        <aside className="hidden w-80 shrink-0 border-l lg:block">
          <CitationPanel
            citations={panelCitations}
            activeIndex={panel.index}
            onSelect={(index) => setPanel({ ...panel, index })}
            onClose={() => setPanel(null)}
          />
        </aside>
      )}

      {/* Citations on small screens: bottom sheet */}
      {panel && panelCitations.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 max-h-[65vh] overflow-hidden rounded-t-2xl border-t shadow-2xl lg:hidden">
          <CitationPanel
            citations={panelCitations}
            activeIndex={panel.index}
            onSelect={(index) => setPanel({ ...panel, index })}
            onClose={() => setPanel(null)}
          />
        </div>
      )}
    </div>
  );
}
