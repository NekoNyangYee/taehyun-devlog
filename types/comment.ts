export interface CommentRow {
  id: number;
  post_id: number;
  parent_id: number | null;
  author_name: string;
  profile_image: string | null;
  content: string;
  created_at: string | null;
  updated_at: string | null;
  can_edit?: boolean;
  can_delete?: boolean;
  status?: boolean;
}
