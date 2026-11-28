import { blogOrigin } from "@components/lib/blogOrigin";

export const dynamic = "force-dynamic";

async function proxy(request: Request) {
  const { pathname, search } = new URL(request.url);
  const headers = new Headers();
  for (const name of ["authorization", "origin", "content-type", "x-blog-request"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const response = await fetch(blogOrigin() + pathname + search, {
    method: request.method,
    headers,
    body: request.method === "GET" ? undefined : await request.arrayBuffer(),
    cache: "no-store",
    redirect: "error",
  });
  return new Response(response.body, {
    status: response.status,
    headers: {
      "Content-Type": response.headers.get("content-type") || "application/json",
      "Cache-Control": "private, no-store",
    },
  });
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
