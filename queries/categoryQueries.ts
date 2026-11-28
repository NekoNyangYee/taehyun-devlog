import { allPages } from "@components/lib/blogApi";
import type { Category } from "@components/types/category";

export const categoriesQueryKey = ["categories"] as const;
export const fetchCategoriesQueryFn = () => allPages<Category>("categories");
