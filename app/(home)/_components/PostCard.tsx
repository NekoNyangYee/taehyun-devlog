import Image from "next/image";
import Link from "next/link";
import { HeartIcon, MessageSquareTextIcon, Grid2X2Plus } from "lucide-react";
import { ReadingTime } from "@components/components/ReadingTime";
import { formatDate } from "@components/lib/util/dayjs";
import { PostStateWithoutContents } from "@components/types/post";
import { CategoryLabel } from "@components/components/CategoryLabel";

/**
 * 게시물 카드 컴포넌트 (Presentational)
 * - Props로 모든 데이터 받음
 * - 순수하게 화면만 렌더링
 * - 로직 없음, 상태 없음
 */
interface PostCardProps {
    post: PostStateWithoutContents;
    categoryName: string;
    categorySlug: string;
    thumbnailUrl?: string | null;
    commentCount: number;
    variant?: "default" | "popular";
}

export function PostCard({
    post,
    categoryName,
    categorySlug,
    thumbnailUrl,
    commentCount,
    variant = "default",
}: PostCardProps) {
    const isPopular = variant === "popular";

    return (
        <article className="group h-full min-w-[300px] max-w-[300px] flex flex-col overflow-hidden rounded-container border border-gray-200 dark:border-white/10 bg-white dark:bg-zinc-900 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-gray-300 dark:hover:border-white/20 relative">
                {isPopular && (
                    <div className="absolute top-3 right-3 z-10 rounded-full bg-red-500 px-3 py-1 text-xs font-bold text-white flex items-center gap-1">
                        <HeartIcon size={12} fill="currentColor" />
                        인기
                    </div>
                )}

                <Link href={`/articles/${categorySlug}/${post.slug}`} className="relative h-48 w-full bg-gradient-to-br from-gray-100 to-gray-200 dark:from-zinc-800 dark:to-zinc-900 overflow-hidden">
                    {thumbnailUrl ? (
                        <Image
                            src={thumbnailUrl}
                            alt={post.title}
                            fill
                            quality={65}
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                            sizes="(max-width: 768px) 100vw, 300px"
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gray-200 text-metricsText">
                            <Grid2X2Plus size={32} />
                        </div>
                    )}
                </Link>

                <div className="flex flex-1 flex-col gap-3 p-5">
                    <div className="flex items-center justify-between gap-2">
                        <CategoryLabel
                            name={categoryName}
                            href={`/articles?category=${encodeURIComponent(categorySlug)}`}
                        />
                    </div>

                    <Link href={`/articles/${categorySlug}/${post.slug}`}>
                        <h3 className="line-clamp-2 text-lg font-semibold leading-tight text-gray-900 dark:text-gray-100 group-hover:text-gray-700 dark:group-hover:text-white transition">
                            {post.title}
                        </h3>
                    </Link>

                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-metricsText">{formatDate(post.created_at)} <ReadingTime minutes={post.reading_time_minutes} /></p>

                    <div className="mt-auto flex items-center gap-4 pt-4 text-sm text-metricsText border-t border-gray-100 dark:border-white/10">
                        <span
                            className={`flex items-center gap-1.5 ${isPopular
                                ? "font-semibold text-red-500"
                                : "hover:text-gray-700 transition"
                                }`}
                        >
                            <HeartIcon size={16} />
                            {post.like_count ?? 0}
                        </span>
                        <span className="flex items-center gap-1.5 hover:text-gray-700 transition">
                            <MessageSquareTextIcon size={16} />
                            {commentCount}
                        </span>
                    </div>
                </div>
        </article>
    );
}
