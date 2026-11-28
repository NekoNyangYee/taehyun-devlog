export interface Category {
  id: number;
  name: string;
  thumbnail: string | null;
}

export type CategorySummary = Pick<Category, "id" | "name">;
