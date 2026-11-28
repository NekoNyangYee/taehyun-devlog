import { allPages, blogApi, type Listing } from "@components/lib/blogApi";
import type { CommentRow } from "@components/types/comment";

export type CommentCountRow = Pick<CommentRow, "id" | "post_id">;
export const commentsQueryKey = (postId?: number, userId?: string) =>
  userId ? ["member", userId, "comments", postId] : ["comments", "post", postId];
export const recentCommentsQueryKey = (limit: number) => ["comments", "recent", limit] as const;
export const commentCountsQueryKey = () => ["comments", "counts"] as const;
export const fetchRecentCommentsQueryFn = async (limit = 5) =>
  (await blogApi<Listing<CommentRow>>(`comments?page_size=${limit}`)).data;
export const fetchCommentsQueryFn = (postId: number, userId?: string) =>
  allPages<CommentRow>(`posts/${postId}/comments`, undefined, userId);
export async function fetchCommentCountsQueryFn(): Promise<CommentCountRow[]> {
  return (await allPages<CommentRow>("comments")).map(({ id, post_id }) => ({ id, post_id }));
}

export const addCommentMutationFn = async ({ post_id, userId, ...body }: {
  post_id: number; userId: string; content: string; parent_id: number | null; status: boolean;
}) => (await blogApi<{ data: CommentRow }>(`posts/${post_id}/comments`, { method: "POST", userId, body })).data;
export const deleteCommentMutationFn = ({ id, userId }: { id: number; userId: string }) =>
  blogApi<void>(`comments/${id}`, { method: "DELETE", userId });
export const updateCommentMutationFn = ({ id, userId, content }: { id: number; userId: string; content: string }) =>
  blogApi<{ data: CommentRow }>(`comments/${id}`, { method: "PATCH", userId, body: { content } });
