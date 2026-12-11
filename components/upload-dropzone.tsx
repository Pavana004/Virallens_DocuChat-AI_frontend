'use client';

import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, FileUp, Loader2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { Progress } from '@/components/ui/progress';
import { documentsKey } from '@/hooks/use-documents';
import { api } from '@/lib/api';
import { cn, formatBytes } from '@/lib/utils';

const MAX_BYTES = 10 * 1024 * 1024;

type UploadStatus = 'uploading' | 'processing' | 'error';
interface UploadItem {
  key: string;
  name: string;
  size: number;
  progress: number;
  status: UploadStatus;
  error?: string;
}

/** Reads the first bytes to check the real PDF signature, not just the file extension. */
async function looksLikePdf(file: File): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  const text = new TextDecoder('latin1').decode(head);
  return text.includes('%PDF-');
}

export function UploadDropzone({ onDone }: { onDone?: () => void }) {
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [items, setItems] = useState<UploadItem[]>([]);

  const patch = (key: string, p: Partial<UploadItem>) =>
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, ...p } : i)));

  async function handleFile(file: File) {
    const key = `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const base: UploadItem = { key, name: file.name, size: file.size, progress: 0, status: 'uploading' };
    setItems((prev) => [base, ...prev]);

    const fail = (error: string) => patch(key, { status: 'error', error });

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      return fail('Only PDF files are supported.');
    }
    if (file.size === 0) return fail('This file is empty.');
    if (file.size > MAX_BYTES) return fail(`File is too large (${formatBytes(file.size)}). Maximum is 10 MB.`);
    if (!(await looksLikePdf(file))) return fail('This file does not look like a valid PDF.');

    try {
      await api.uploadDocument(file, (progress) => patch(key, { progress }));
      patch(key, { progress: 100, status: 'processing' });
      qc.invalidateQueries({ queryKey: documentsKey }); // list now polls until it is ready
      onDone?.();
      // the card disappears on its own; the document row shows live processing status
      setTimeout(() => setItems((prev) => prev.filter((i) => i.key !== key)), 4000);
    } catch (err) {
      fail((err as Error).message);
    }
  }

  function handleFiles(files: FileList | null) {
    if (!files) return;
    Array.from(files).forEach((f) => void handleFile(f));
    if (inputRef.current) inputRef.current.value = '';
  }

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed bg-background px-6 py-10 text-center transition-colors',
          dragging ? 'border-primary bg-accent' : 'border-input hover:border-primary/50 hover:bg-accent/40',
        )}
      >
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <FileUp className="h-5 w-5" />
        </div>
        <p className="text-sm font-medium">Drag & drop PDFs here, or click to browse</p>
        <p className="mt-1 text-xs text-muted-foreground">PDF only · up to 10 MB · text-based PDFs (no scans)</p>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.key} className="animate-fade-in rounded-lg border bg-background p-3">
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.name}</p>
                  {item.status === 'uploading' && (
                    <div className="mt-2 flex items-center gap-3">
                      <Progress value={item.progress} />
                      <span className="w-10 text-right text-xs text-muted-foreground">{item.progress}%</span>
                    </div>
                  )}
                  {item.status === 'processing' && (
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Uploaded - extracting text and creating embeddings…
                    </p>
                  )}
                  {item.status === 'error' && (
                    <p className="mt-1 flex items-start gap-1.5 text-xs text-destructive">
                      <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
                      {item.error}
                    </p>
                  )}
                </div>
                {item.status === 'processing' && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                {item.status === 'error' && (
                  <button
                    onClick={() => setItems((prev) => prev.filter((i) => i.key !== item.key))}
                    className="rounded p-1 text-muted-foreground hover:bg-accent"
                    aria-label="Dismiss"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
