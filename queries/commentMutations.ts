import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addCommentMutationFn, deleteCommentMutationFn, updateCommentMutationFn, commentsQueryKey } from "./commentQueries";

export function useCommentMutations(postId: number, userId?: string) {
  const client = useQueryClient();
  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["comments"] }),
      client.invalidateQueries({ queryKey: commentsQueryKey(postId, userId) }),
    ]);
  };
  return {
    add: useMutation({ mutationFn: addCommentMutationFn, onSuccess: refresh }),
    update: useMutation({ mutationFn: updateCommentMutationFn, onSuccess: refresh }),
    remove: useMutation({ mutationFn: deleteCommentMutationFn, onSuccess: refresh }),
  };
}
