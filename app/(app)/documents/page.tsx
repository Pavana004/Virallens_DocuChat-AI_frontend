'use client';

import { Loader2 } from 'lucide-react';
import { DocumentList } from '@/components/document-list';
import { UploadDropzone } from '@/components/upload-dropzone';
import { useDocuments } from '@/hooks/use-documents';

export default function DocumentsPage() {
  const { data: docs, isLoading, error } = useDocuments();

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">My Documents</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Uploading a file with the same name as an existing one creates a new version; only the newest ready version is searched.
        </p>
      </div>

      <UploadDropzone />

      {isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{(error as Error).message}</p>
      ) : (
        <DocumentList documents={docs ?? []} />
      )}
    </div>
  );
}
