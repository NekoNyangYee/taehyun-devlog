export function blogOrigin() {
  const configured = process.env.BLOG_API_PROXY_ORIGIN;
  if (configured) return new URL(configured).origin;
  if (process.env.VERCEL_ENV === "production") return "https://taehyun-devlog.tail969319.ts.net";
  if (process.env.VERCEL_ENV === "preview") throw new Error("Set BLOG_API_PROXY_ORIGIN for Preview.");
  return "http://127.0.0.1:8000";
}
