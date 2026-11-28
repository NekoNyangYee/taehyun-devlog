import { allPages, blogApi, type Listing } from "@components/lib/blogApi";
import type { PostState, PostStateWithoutContents } from "@components/types/post";

export const postsQueryKey = ["posts"] as const;
export const bookmarkQueryKey = (userId?: string) => ["member", userId, "bookmarks"] as const;
export const postDetailQueryKey = (slug: string) => ["posts", "detail", slug] as const;
export const postsPageQueryKey = (page: number, size: number) => ["posts", "page", page, size] as const;
export const featuredPostsQueryKey = (limit: number) => ["posts", "featured", limit] as const;
export const popularPostsQueryKey = (limit: number) => ["posts", "popular", limit] as const;

export const fetchPostsQueryFn = () => allPages<PostStateWithoutContents>("posts");
export const searchPosts = (q: string) => allPages<PostStateWithoutContents>("posts", new URLSearchParams({ q }));

export async function fetchPostsPageQueryFn(page: number, size: number, sort = "newest") {
  const { data, meta } = await blogApi<Listing<PostStateWithoutContents>>(
    `posts?page=${page}&page_size=${size}&sort=${sort}`
  );
  return { posts: data, total: meta.total, totalPages: meta.total_pages };
}
export const fetchFeaturedPostsQueryFn = async (limit: number) => (await fetchPostsPageQueryFn(1, limit)).posts;
export const fetchPopularPostsQueryFn = async (limit: number) => (await fetchPostsPageQueryFn(1, limit, "popular")).posts;

export function decodeRouteParam(value: string) {
  try { return decodeURIComponent(value); } catch { return value; }
}
export async function fetchPostByIdQueryFn(routeSlug: string) {
  const slug = encodeURIComponent(decodeRouteParam(routeSlug));
  return (await blogApi<{ data: PostState }>(`posts/slug/${slug}`)).data;
}

export async function fetchBookmarksQueryFn(userId?: string) {
  if (!userId) return [];
  const rows = await allPages<{ post_id: number }>("bookmarks", undefined, userId);
  return rows.map(row => row.post_id);
}

type PostAction = { userId: string; postId: number };
export const addBookmarkMutationFn = ({ userId, postId }: PostAction) =>
  blogApi<void>(`bookmarks/${postId}`, { userId, method: "PUT" });
export const removeBookmarkMutationFn = ({ userId, postId }: PostAction) =>
  blogApi<void>(`bookmarks/${postId}`, { userId, method: "DELETE" });

export async function toggleLikeMutationFn({ postId, userId, like }: PostAction & { like: boolean }) {
  const { data } = await blogApi<{ data: { post_id: number; like_count: number; liked: boolean } }>(
    `posts/${postId}/like`, { userId, method: like ? "PUT" : "DELETE" }
  );
  return data;
}
