export interface PostState {
  id: number;
  slug: string;
  tags?: string[];
  excerpt?: string | null;
  reading_time_minutes?: number;
  title: string;
  contents: string;
  author_name: string | null;
  created_at: string | null;
  updated_at?: string | null;
  like_count: number | null;
  category_id: number | null;
  author_profile_image?: string | null;
}
export type PostStateWithoutContents = Omit<PostState, "contents">;
export type PostMeta = Pick<PostStateWithoutContents, "id" | "title" | "author_name" | "created_at" | "category_id">;
