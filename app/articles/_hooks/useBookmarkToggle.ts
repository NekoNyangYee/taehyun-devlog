"use client";

import {
    useAddBookmark,
    useRemoveBookmark,
} from "@components/queries/postMutations";
import { useLoginModalStore } from "@components/store/loginModalStore";
import { useAppAlertDialog } from "@components/components/AppAlertDialogProvider";

/**
 * 북마크 토글 로직 Hook
 * - 북마크 추가/제거 mutation
 * - 로그인 체크
 */
export function useBookmarkToggle(userId?: string) {
    const addBookmarkMutation = useAddBookmark(userId);
    const removeBookmarkMutation = useRemoveBookmark(userId);
    const { showAlert } = useAppAlertDialog();

    const toggleBookmark = async (
        postId: number,
        isBookmarked: boolean,
        e?: React.MouseEvent
    ) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }

        if (!userId) {
            useLoginModalStore.getState().open();
            return;
        }

        try {
            const mutation = isBookmarked ? removeBookmarkMutation : addBookmarkMutation;
            await mutation.mutateAsync({ userId, postId });
        } catch (error) {
            await showAlert({ title: "북마크", description: (error as Error).message });
        }
    };

    return { toggleBookmark };
}
