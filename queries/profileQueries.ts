import { useQuery } from "@tanstack/react-query";
import { blogApi } from "@components/lib/blogApi";

interface Profile {
  id: string;
  bio: string | null;
  nickname: string | null;
  profile_image: string | null;
  profile_banner: string | null;
}
export function useMyProfile(userId?: string) {
  return useQuery({
    queryKey: ["member", userId, "profile"],
    queryFn: async () => (await blogApi<{ data: Profile }>("me/profile", { userId })).data,
    enabled: !!userId,
  });
}
