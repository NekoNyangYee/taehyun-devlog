"use client";

import { Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import Image from "next/image";
import { useSessionStore } from "@components/store/sessionStore";
import { useQuery } from "@tanstack/react-query";
import {
  postsQueryKey,
  searchPosts,
  bookmarkQueryKey,
  fetchBookmarksQueryFn,
} from "@components/queries/postQueries";
import {
  categoriesQueryKey,
  fetchCategoriesQueryFn,
} from "@components/queries/categoryQueries";
import {
  commentCountsQueryKey,
  fetchCommentCountsQueryFn,
} from "@components/queries/commentQueries";
import { PostStateWithoutContents } from "@components/types/post";
import { lowerURL } from "@components/lib/util/lowerURL";
import { Filters, useRecent } from "./SearchTools";
import { PostListItem } from "./PostListItem";

export default function SearchBar({ isLight = false }: { isLight?: boolean }) {
  const [isOpen, setIsOpen] = useState(false);

  const [keyword, setKeyword] = useState("");
  const [showAllPosts, setShowAllPosts] = useState(false);
  const [showAllBookmarks, setShowAllBookmarks] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);

  const { session } = useSessionStore();
  const userId = session?.user?.id;
  const normalizedKeyword = keyword.trim().toLowerCase();

  const { recent, remember } = useRecent(userId);
  const [categoryId, setCategoryId] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setTerm(normalizedKeyword), 220);
    return () => clearTimeout(t);
  }, [normalizedKeyword]);
  useEffect(() => {
    function open(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen(true);
      }
    }
    window.addEventListener("keydown", open);
    return () => window.removeEventListener("keydown", open);
  }, []);
  const {
    data: posts = [],
    isFetching,
    isError,
  } = useQuery({
    queryKey: [...postsQueryKey, "search", term],
    queryFn: () => searchPosts(term),
    enabled: isOpen && !!term,
  });

  const { data: categories = [] } = useQuery({
    queryKey: categoriesQueryKey,
    queryFn: fetchCategoriesQueryFn,
    enabled: isOpen,
  });

  const { data: bookmarks = [] } = useQuery({
    queryKey: bookmarkQueryKey(userId),
    queryFn: () => fetchBookmarksQueryFn(userId),
    enabled: isOpen && Boolean(userId),
  });

  const { data: commentCounts = [] } = useQuery({
    queryKey: commentCountsQueryKey(),
    queryFn: () => fetchCommentCountsQueryFn(),
    enabled: isOpen && posts.length > 0,
  });

  const bookmarkedPosts = useMemo(
    () => posts.filter((post) => bookmarks.includes(post.id)),
    [bookmarks, posts],
  );

  const matchesCategory = (p: PostStateWithoutContents) =>
    !categoryId || String(p.category_id) === categoryId;
  const filteredPosts = posts.filter(matchesCategory);
  const filteredBookmarkedPosts = bookmarkedPosts.filter(matchesCategory);

  const getCategory = (post: PostStateWithoutContents) =>
    categories.find((cat) => cat.id === post.category_id);

  const resetExpandedState = useCallback(() => {
    setShowAllPosts(false);
    setShowAllBookmarks(false);
  }, []);

  const handleOpen = () => setIsOpen(true);
  const handleClose = useCallback(() => {
    setIsOpen(false);
    resetExpandedState();
    setKeyword("");
    setTerm("");
  }, [resetExpandedState]);

  const renderPostItem = (
    post: PostStateWithoutContents,
    variant: "post" | "bookmark" = "post",
  ) => {
    const category = getCategory(post);
    const commentCount = commentCounts.filter(
      (comment) => comment.post_id === post.id,
    ).length;

    return (
      <div
        key={`${variant}-${post.id}`}
        onClick={() => {
          remember(keyword.trim());
          handleClose();
        }}
      >
        <PostListItem
          post={post}
          searchTerm={term}
          categoryName={category?.name || "미분류"}
          categorySlug={lowerURL(category?.name || "uncategorized")}
          thumbnailUrl={category?.thumbnail}
          commentCount={commentCount}
          variant="compact"
        />
      </div>
    );
  };

  const renderSection = <T,>({
    title,
    count,
    items,
    showAll,
    onToggle,
    renderItem,
    hideHeader = false,
  }: {
    title: string;
    count: number;
    items: T[];
    showAll: boolean;
    onToggle: () => void;
    renderItem: (item: T) => React.ReactNode;
    hideHeader?: boolean;
  }) => {
    if (count === 0) return null;

    return (
      <section className="mb-8 last:mb-0">
        {!hideHeader && (
          <div className="mb-6 flex items-center justify-between">
            <h3 className="text-lg font-bold text-gray-950 dark:text-white">
              {title}
            </h3>
            <span className="text-sm font-medium text-metricsText">
              {count}
            </span>
          </div>
        )}
        <div className="flex flex-col gap-6">{items.map(renderItem)}</div>
        {count > 5 && (
          <div className="mt-8">
            <button
              className="w-full rounded-xl bg-gray-100 px-4 py-3 text-sm font-semibold text-gray-800 transition-colors hover:bg-gray-200 dark:bg-white/10 dark:text-gray-100 dark:hover:bg-white/15"
              onClick={onToggle}
            >
              {showAll ? "접기" : `더보기 (${count - 5}개)`}
            </button>
          </div>
        )}
      </section>
    );
  };

  const hasKeyword = keyword.trim().length > 0;
  const hasResults =
    filteredPosts.length > 0 || filteredBookmarkedPosts.length > 0;

  const popup = (
    <Dialog
      open={isOpen}
      onOpenChange={(value) => {
        if (!value) handleClose();
      }}
    >
      <DialogContent
        className="flex h-[min(42rem,calc(100dvh-2rem))] max-w-2xl flex-col overflow-hidden"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          searchInput.current?.focus();
        }}
      >
        <DialogTitle className="px-6 pt-5 text-xl font-bold tracking-tight">
          빠른 검색
        </DialogTitle>
        <DialogDescription className="mt-3 px-6 text-[15px] leading-6 text-neutral-800 dark:text-zinc-300">
          아티클과 북마크를 한곳에서 찾아보세요.
        </DialogDescription>
        <div className="mx-5 mb-4 mt-3 flex h-12 shrink-0 items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50 px-4 shadow-sm transition focus-within:border-neutral-400 focus-within:ring-4 focus-within:ring-neutral-100 dark:border-white/15 dark:bg-white/5 dark:focus-within:ring-white/10">
          <Search
            size={20}
            className="shrink-0 text-gray-500 dark:text-gray-400"
          />
          <input
            type="text"
            aria-label="아티클과 북마크 검색"
            placeholder="검색어를 입력하세요"
            className="h-full min-w-0 flex-1 bg-transparent text-base font-medium text-gray-950 outline-none placeholder:text-gray-400 dark:text-gray-50 dark:placeholder:text-gray-500"
            ref={searchInput}
            maxLength={300}
            value={keyword}
            onChange={(event) => {
              setKeyword(event.target.value);
              if (event.target.value.length === 0) resetExpandedState();
            }}
          />
        </div>

        <Filters
          categories={categories}
          value={categoryId}
          select={setCategoryId}
          recent={recent}
          choose={setKeyword}
          clear={() => remember("")}
        />
        <div
          id="search-results-container"
          className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 content-scrollbar sm:px-8 sm:pb-8"
        >
          {!hasKeyword && (
            <div className="flex h-full min-h-0 flex-col items-center justify-center px-6 py-12 text-center">
              <Image
                src="/search.webp"
                alt="아티클 검색"
                width={240}
                height={160}
                quality={75}
                className="h-auto w-48 sm:w-56"
                sizes="(max-width: 640px) 192px, 224px"
                priority
              />
              <p className="text-sm font-semibold text-gray-950 dark:text-gray-50">
                궁금한 아티클을 찾아보세요.
              </p>
              <p className="mt-1 text-sm text-center text-gray-500 dark:text-gray-400">
                제목, 본문, 코드, #태그를 검색하면 관련 아티클과 북마크를 함께
                확인할 수 있어요.
              </p>
            </div>
          )}

          {hasKeyword &&
            (term !== normalizedKeyword || isFetching || isError) && (
              <p className="py-6 text-center">
                {isError ? "검색에 실패했습니다." : "검색 중…"}
              </p>
            )}
          {hasKeyword &&
            term === normalizedKeyword &&
            !isFetching &&
            !isError &&
            !hasResults && (
              <div className="flex h-full min-h-0 flex-col items-center justify-center px-6 py-12 text-center">
                <Image
                  src="/search.webp"
                  alt="검색 결과 없음"
                  width={240}
                  height={160}
                  quality={75}
                  className="h-auto w-48 sm:w-56"
                  sizes="(max-width: 640px) 192px, 224px"
                />
                <p className="mt-4 text-sm font-semibold text-gray-950 dark:text-gray-50">
                  검색 결과가 없습니다.
                </p>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  다른 검색어로 다시 시도해 주세요.
                </p>
              </div>
            )}

          {hasKeyword &&
            term === normalizedKeyword &&
            hasResults &&
            renderSection({
              title: "아티클",
              count: filteredPosts.length,
              items: filteredPosts.slice(
                0,
                showAllPosts ? filteredPosts.length : 5,
              ),
              showAll: showAllPosts,
              onToggle: () => setShowAllPosts((current) => !current),
              renderItem: (post) => renderPostItem(post),
              hideHeader: true,
            })}

          {hasKeyword &&
            term === normalizedKeyword &&
            hasResults &&
            session &&
            renderSection({
              title: "나의 북마크",
              count: filteredBookmarkedPosts.length,
              items: filteredBookmarkedPosts.slice(
                0,
                showAllBookmarks ? filteredBookmarkedPosts.length : 5,
              ),
              showAll: showAllBookmarks,
              onToggle: () => setShowAllBookmarks((current) => !current),
              renderItem: (post) => renderPostItem(post, "bookmark"),
            })}
        </div>
      </DialogContent>
    </Dialog>
  );

  return (
    <>
      <div className="relative">
        <button
          onClick={handleOpen}
          aria-label="검색"
          className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors duration-300 ${
            isLight
              ? "text-white hover:bg-white/15"
              : "text-[rgba(3,18,40,0.7)] hover:bg-white/40 hover:backdrop-blur-md dark:text-gray-200 dark:hover:bg-white/10 dark:hover:backdrop-blur-md"
          }`}
        >
          <Search size={20} className="transition-colors duration-300" />
        </button>
      </div>
      {popup}
    </>
  );
}
