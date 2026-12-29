import Link from "next/link";
import {
  BookmarkIcon,
  HeartIcon,
  MessageSquareTextIcon,
} from "lucide-react";
import { ReadingTime } from "@components/components/ReadingTime";
import { formatDate } from "@components/lib/util/dayjs";
import { cn } from "@components/lib/utils";
import { PostStateWithoutContents } from "@components/types/post";
import { CategoryLabel } from "@components/components/CategoryLabel";

/**
 * 게시물 그리드 카드 컴포넌트 (Presentational)
 * - 북마크 버튼 포함
 * - 순수하게 화면만 렌더링
 */
interface PostGridCardProps {
  post: PostStateWithoutContents;
  categoryName: string;
  categorySlug: string;
  thumbnailUrl?: string | null;
  commentCount: number;
  isBookmarked: boolean;
  showBookmark: boolean;
  onBookmarkToggle: (e: React.MouseEvent) => void;
}

export function PostGridCard({
  post,
  categoryName,
  categorySlug,
  thumbnailUrl,
  commentCount,
  isBookmarked,
  showBookmark,
  onBookmarkToggle,
}: PostGridCardProps) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-container border border-gray-200 dark:border-white/10 bg-white dark:bg-zinc-900 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg dark:hover:border-white/20">
      <Link
        href={`/articles/${encodeURIComponent(categorySlug)}/${post.slug}`}
        className="relative h-40 w-full bg-gray-100 dark:bg-zinc-800"
      >
          {thumbnailUrl ? (
            <img
              src={thumbnailUrl}
              alt="Post Thumbnail"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gray-200 dark:bg-zinc-800 text-sm text-metricsText">
              이미지 없음
            </div>
          )}
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-5">
          <div className="flex items-center justify-between">
            <CategoryLabel
              name={categoryName}
              href={`/articles?category=${encodeURIComponent(categorySlug)}`}
            />
            {showBookmark && (
              <button
                onClick={onBookmarkToggle}
                className="relative z-10 pointer-events-auto"
                type="button"
              >
                <BookmarkIcon
                  size={18}
                  className={cn(
                    isBookmarked ? "fill-yellow-500 stroke-none" : "fill-none",
                  )}
                />
              </button>
            )}
          </div>

          <Link href={`/articles/${encodeURIComponent(categorySlug)}/${post.slug}`}>
            <h3 className="truncate text-lg font-semibold leading-tight text-gray-900 dark:text-gray-100">
              {post.title}
            </h3>
          </Link>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-metricsText">
            {formatDate(post.created_at)} <ReadingTime minutes={post.reading_time_minutes} />
          </p>

          <div className="mt-auto flex items-center gap-4 pt-3 text-sm text-metricsText">
            <span className="flex items-center gap-1">
              <HeartIcon size={16} />
              {post.like_count}
            </span>
            <span className="flex items-center gap-1">
              <MessageSquareTextIcon size={16} />
              {commentCount}
            </span>
          </div>
      </div>
    </article>
  );
}
