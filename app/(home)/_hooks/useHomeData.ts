"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import {
    featuredPostsQueryKey,
    fetchFeaturedPostsQueryFn,
    popularPostsQueryKey,
    fetchPopularPostsQueryFn,
    postsPageQueryKey,
    fetchPostsPageQueryFn,
    postsQueryKey,
    fetchPostsQueryFn,
} from "@components/queries/postQueries";
import {
    categoriesQueryKey,
    fetchCategoriesQueryFn,
} from "@components/queries/categoryQueries";
import {
    recentCommentsQueryKey,
    fetchRecentCommentsQueryFn,
    commentCountsQueryKey,
    fetchCommentCountsQueryFn,
} from "@components/queries/commentQueries";
import { PostStateWithoutContents } from "@components/types/post";

const FEATURED_LIMIT = 5;
const POPULAR_LIMIT = 10;
const RECENT_COMMENTS_LIMIT = 10;

/** 렌더마다 새 배열을 만들지 않도록 안정적인 빈 배열 참조 */
const EMPTY_POSTS: PostStateWithoutContents[] = [];

/**
 * 홈 페이지 데이터 관리 Hook
 * - 전체 아티클은 FastAPI 페이지네이션으로 페이지 단위 조회
 * - 캐러셀/인기 글/최신 댓글은 각각 가벼운 전용 쿼리로 분리해 과다 패칭 방지
 */
export function useHomeData(page: number, pageSize: number) {
    const { data: categories = [], isLoading: isCategoriesLoading } = useQuery({
        queryKey: categoriesQueryKey,
        queryFn: fetchCategoriesQueryFn,
    });

    const { data: publicCards = EMPTY_POSTS, isLoading: isPublicCardsLoading } = useQuery({
        queryKey: postsQueryKey,
        queryFn: fetchPostsQueryFn,
    });
    const categoryCounts = useMemo(() => {
        const counts: Record<number, number> = {};
        for (const { category_id } of publicCards) {
            if (category_id !== null) counts[category_id] = (counts[category_id] ?? 0) + 1;
        }
        return counts;
    }, [publicCards]);

    // 상단 캐러셀 (최신 공개 게시물 5개)
    const { data: featured = [], isLoading: isFeaturedLoading } = useQuery({
        queryKey: featuredPostsQueryKey(FEATURED_LIMIT),
        queryFn: () => fetchFeaturedPostsQueryFn(FEATURED_LIMIT),
    });

    // 인기 있는 글 (좋아요 상위)
    const { data: popularPosts = [], isLoading: isPopularLoading } = useQuery({
        queryKey: popularPostsQueryKey(POPULAR_LIMIT),
        queryFn: () => fetchPopularPostsQueryFn(POPULAR_LIMIT),
    });

    // 전체 아티클 — 서버 페이지네이션. 페이지 전환 시 이전 데이터 유지(깜빡임 방지)
    const { data: pageData, isLoading: isPageLoading, isFetching: isPageFetching } = useQuery({
        queryKey: postsPageQueryKey(page, pageSize),
        queryFn: () => fetchPostsPageQueryFn(page, pageSize),
        placeholderData: keepPreviousData,
    });
    const posts = pageData?.posts ?? EMPTY_POSTS;
    const total = pageData?.total ?? 0;
    const totalPages = Math.max(1, pageData?.totalPages ?? 0);

    // 현재 페이지 + 캐러셀에 노출된 게시물의 댓글만 조회 (수 표시용)
    const { data: comments = [], isLoading: isCommentsLoading } = useQuery({
        queryKey: commentCountsQueryKey(),
        queryFn: () => fetchCommentCountsQueryFn(),
        enabled: posts.length > 0 || featured.length > 0,
    });

    // 최신 댓글 (전역) + 해당 게시물 제목 매핑
    const { data: recentComments = [], isLoading: isRecentCommentsLoading } = useQuery({
        queryKey: recentCommentsQueryKey(RECENT_COMMENTS_LIMIT),
        queryFn: () => fetchRecentCommentsQueryFn(RECENT_COMMENTS_LIMIT),
    });
    return {
        isLoading: isCategoriesLoading || isPublicCardsLoading || isFeaturedLoading ||
            isPopularLoading || isPageLoading || isCommentsLoading || isRecentCommentsLoading,
        featured,
        posts,
        total,
        totalPages,
        isPageFetching,
        categories,
        categoryCounts,
        comments,
        popularPosts,
        recentComments,
        recentCommentPosts: publicCards,
    };
}
