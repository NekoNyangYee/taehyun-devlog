import { blogOrigin } from "./blogOrigin";

export type Listing<T> = {
  data: T[];
  meta: { page: number; page_size: number; total: number; total_pages: number };
};

export class BlogApiError extends Error {
  constructor(public status: number, public code: string, message?: string) {
    super(status === 403 && code === "APPROVAL_REQUIRED"
      ? "계정 승인 후 이 기능을 사용할 수 있습니다."
      : message || `요청을 처리하지 못했습니다 (${status}).`);
  }
}

type Options = { userId?: string; method?: "POST" | "PUT" | "PATCH" | "DELETE"; body?: object };

export async function blogApi<T>(path: string, { userId, method, body }: Options = {}): Promise<T> {
  const headers = new Headers();
  if (method) headers.set("X-Blog-Request", "1");
  if (body) headers.set("Content-Type", "application/json");
  if (userId || method) {
    const { supabase } = await import("./supabaseClient");
    const { data: { session } } = await supabase.auth.getSession();
    if (!session || session.user.id !== userId) {
      throw new BlogApiError(401, "SESSION_CHANGED", "로그인 상태를 확인해 주세요.");
    }
    headers.set("Authorization", `Bearer ${session.access_token}`);
  }
  const origin = typeof window === "undefined" ? blogOrigin() : "";
  const response = await fetch(`${origin}/api/v1/user/${path}`, {
    method, headers, body: body && JSON.stringify(body), cache: "no-store", credentials: "omit",
  });
  if (!response.ok) {
    const failure = await response.json().catch(() => null);
    throw new BlogApiError(response.status, failure?.error?.code ?? "", failure?.error?.message);
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}

export async function allPages<T>(path: string, params = new URLSearchParams(), userId?: string) {
  const query = new URLSearchParams(params);
  query.set("page_size", "100");
  const rows: T[] = [];
  for (let page = 1; ; page++) {
    query.set("page", String(page));
    const { data, meta } = await blogApi<Listing<T>>(`${path}?${query}`, { userId });
    rows.push(...data);
    if (page >= meta.total_pages || !data.length) return rows;
  }
}
