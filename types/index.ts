export type DocumentStatus = 'processing' | 'ready' | 'failed' | 'superseded';

export interface DocumentItem {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  status: DocumentStatus;
  errorMessage: string | null;
  version: number;
  isActive: boolean;
  pageCount: number | null;
  chunkCount: number | null;
  createdAt: string;
}

export interface Citation {
  chunkId: string;
  documentId: string;
  sourceDocument: string;
  pageNumber: number;
  excerpt: string;
  similarity: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations: Citation[];
  createdAt?: string;
  isError?: boolean;
}

export interface AskResponse {
  conversationId: string;
  answer: string;
  citations: Citation[];
  foundInContext: boolean;
}

export interface ConversationSummary {
  id: string;
  documentId: string;
  documentName: string;
  createdAt: string;
}

export interface ConversationDetail {
  conversation: { id: string; documentId: string; documentName: string; createdAt: string };
  messages: ChatMessage[];
}
