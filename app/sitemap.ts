import { MetadataRoute } from "next";
import { fetchPostsQueryFn } from "@components/queries/postQueries";
import { fetchCategoriesQueryFn } from "@components/queries/categoryQueries";
import { SITE_URL } from "@components/lib/siteUrl";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = SITE_URL;

    // 정적 페이지들
    const staticPages: MetadataRoute.Sitemap = [
        {
            url: baseUrl,
            lastModified: new Date(),
            changeFrequency: "daily",
            priority: 1.0,
        },
        {
            url: `${baseUrl}/articles`,
            lastModified: new Date(),
            changeFrequency: "daily",
            priority: 0.9,
        },
        {
            url: `${baseUrl}/bookmarks`,
            lastModified: new Date(),
            changeFrequency: "daily",
            priority: 0.7,
        },
        {
            url: `${baseUrl}/profile`,
            lastModified: new Date(),
            changeFrequency: "monthly",
            priority: 0.5,
        },
    ];

    const [posts, categories] = await Promise.all([fetchPostsQueryFn(), fetchCategoriesQueryFn()]);
    const postPages: MetadataRoute.Sitemap = posts.map(post => {
        const categoryName = categories.find(c => c.id === post.category_id)?.name || "uncategorized";
        return {
            url: `${baseUrl}/articles/${encodeURIComponent(categoryName)}/${encodeURIComponent(post.slug)}`,
            lastModified: post.updated_at || post.created_at || undefined,
            changeFrequency: "weekly" as const,
            priority: 0.8,
        };
    });

    return [...staticPages, ...postPages];
}
