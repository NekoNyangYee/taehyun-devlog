import { Metadata } from "next";
import { createHash } from "node:crypto";
import { cache } from "react";
import { SITE_URL } from "@components/lib/siteUrl";
import { notFound } from "next/navigation";
import { BlogApiError } from "@components/lib/blogApi";
import { fetchPostByIdQueryFn, decodeRouteParam } from "@components/queries/postQueries";
import { fetchCategoriesQueryFn } from "@components/queries/categoryQueries";
import PostDetailClient from "./PostDetailClient";

interface PageProps {
  params: Promise<{
    category: string;
    id: string;
  }>;
}

const getPost = cache(async (slug: string) => {
  try {
    return await fetchPostByIdQueryFn(slug);
  } catch (error) {
    if (error instanceof BlogApiError && error.status === 404) return null;
    throw error;
  }
});
const getCategories = cache(fetchCategoriesQueryFn);

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const { id, category } = resolvedParams;

  const [post, categories] = await Promise.all([getPost(id), getCategories()]);
  if (!post) return {
    title: "아티클을 찾을 수 없습니다 | TaeHyun's Devlog",
    description: "요청하신 아티클을 찾을 수 없습니다.",
  };
  const categoryData = categories.find(row => row.id === post.category_id);

  const description = `${post.title} - ${categoryData?.name || ''} 카테고리의 아티클입니다.`;

  const baseUrl = SITE_URL;
  const postUrl = `${baseUrl}/articles/${encodeURIComponent(decodeRouteParam(category))}/${encodeURIComponent(post.slug)}`;
  const ogImageVersion = post.updated_at ?? createHash("sha256")
    .update(JSON.stringify([post.title, post.created_at, categoryData?.name, categoryData?.thumbnail]))
    .digest("hex").slice(0, 16);
  const ogImage = `${postUrl}/og-image?v=${encodeURIComponent(ogImageVersion)}`;

  return {
    title: `${post.title} | TaeHyun's Devlog`,
    description: description || `${post.title} - TaeHyun's Devlog`,
    openGraph: {
      title: post.title,
      description: description || `${post.title} - TaeHyun's Devlog`,
      url: postUrl,
      siteName: "TaeHyun's Devlog",
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
      locale: "ko_KR",
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: description || `${post.title} - TaeHyun's Devlog`,
      images: [ogImage],
    },
  };
}

export default async function PostDetailPage({ params }: PageProps) {
  const resolvedParams = await params;
  const [post, categories] = await Promise.all([getPost(resolvedParams.id), getCategories()]);
  if (!post) notFound();
  return <PostDetailClient key={post.id} initialPost={post} initialCategories={categories} />;
}
