import { supabase } from "./supabase";
import type {
  AskResponse,
  ConversationDetail,
  ConversationSummary,
  DocumentItem,
} from "@/types";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  "https://virallens-docu-chat-ai-backend.vercel.app/"
).replace(/\/$/, "");

export class ApiClientError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

async function getToken(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token)
    throw new ApiClientError(
      "You are signed out. Please sign in again.",
      401,
      "UNAUTHORIZED",
    );
  return token;
}

function toError(status: number, body: unknown): ApiClientError {
  const err = (body as { error?: { code?: string; message?: string } } | null)
    ?.error;
  return new ApiClientError(
    err?.message ?? `Request failed (${status}).`,
    status,
    err?.code ?? "REQUEST_FAILED",
  );
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getToken();
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      ...init,
      headers: {
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw new ApiClientError(
      "Cannot reach the server. Check your connection and that the backend is running.",
      0,
      "NETWORK",
    );
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) throw toError(res.status, body);
  return body.data as T;
}

export const api = {
  listDocuments: () => request<DocumentItem[]>("/documents"),
  deleteDocument: (id: string) =>
    request<{ deleted: boolean }>(`/documents/${id}`, { method: "DELETE" }),
  getDocumentUrl: (id: string) =>
    request<{ url: string }>(`/documents/${id}/url`),

  /** Upload with progress (fetch has no upload progress events, XHR does). */
  async uploadDocument(
    file: File,
    onProgress: (percent: number) => void,
  ): Promise<DocumentItem> {
    const token = await getToken();
    return new Promise<DocumentItem>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${API_URL}/api/documents/upload`);
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable)
          onProgress(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onerror = () =>
        reject(
          new ApiClientError(
            "Upload failed. Check your connection and that the backend is running.",
            0,
            "NETWORK",
          ),
        );
      xhr.onload = () => {
        let body: { success?: boolean; data?: DocumentItem } | null = null;
        try {
          body = JSON.parse(xhr.responseText);
        } catch {
          /* non-JSON response */
        }
        if (xhr.status >= 200 && xhr.status < 300 && body?.success && body.data)
          resolve(body.data);
        else reject(toError(xhr.status, body));
      };
      const form = new FormData();
      form.append("file", file);
      xhr.send(form);
    });
  },

  ask: (payload: {
    documentId: string;
    conversationId?: string;
    question: string;
  }) =>
    request<AskResponse>("/chat/ask", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getConversation: (id: string) => request<ConversationDetail>(`/chat/${id}`),
  listConversations: () => request<ConversationSummary[]>("/chat"),
};
