'use client';

import { CheckCircle2, FileText, Loader2, Upload } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { DocumentList } from '@/components/document-list';
import { UploadDropzone } from '@/components/upload-dropzone';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useRequireSession } from '@/hooks/use-session';
import { useDocuments } from '@/hooks/use-documents';

function Stat({ label, value, icon: Icon }: { label: string; value: number | string; icon: typeof FileText }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-2xl font-semibold leading-none">{value}</p>
          <p className="mt-1 text-sm text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { session } = useRequireSession();
  const { data: docs, isLoading, error } = useDocuments();
  const [showUpload, setShowUpload] = useState(false);

  const name = session?.user.email?.split('@')[0] ?? 'there';
  const total = docs?.length ?? 0;
  const processed = docs?.filter((d) => d.status === 'ready').length ?? 0;
  const recent = docs?.slice(0, 5) ?? [];

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Welcome back, {name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Upload a PDF and ask it anything - answers come with page citations.</p>
        </div>
        <Button onClick={() => setShowUpload((v) => !v)}>
          <Upload className="h-4 w-4" /> Upload Document
        </Button>
      </div>

      {showUpload && <UploadDropzone />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Stat label="Total documents" value={isLoading ? '–' : total} icon={FileText} />
        <Stat label="Processed documents" value={isLoading ? '–' : processed} icon={CheckCircle2} />
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Recent documents</h2>
          <Link href="/documents" className="text-sm text-muted-foreground hover:text-foreground">
            View all
          </Link>
        </div>
        {isLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{(error as Error).message}</p>
        ) : (
          <DocumentList documents={recent} />
        )}
      </section>
    </div>
  );
}
