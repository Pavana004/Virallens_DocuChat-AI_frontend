'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { DocumentItem } from '@/types';

export const documentsKey = ['documents'] as const;

/** Lists documents and polls every 2.5s while any of them is still processing. */
export function useDocuments() {
  return useQuery<DocumentItem[]>({
    queryKey: documentsKey,
    queryFn: api.listDocuments,
    refetchInterval: (query) =>
      query.state.data?.some((d) => d.status === 'processing') ? 2500 : false,
  });
}

export function useDeleteDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteDocument(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: documentsKey });
      qc.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}
