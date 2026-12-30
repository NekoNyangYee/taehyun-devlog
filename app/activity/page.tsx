import { redirect } from "next/navigation";

export const metadata = {
  title: "Activity | TaeHyun's Devlog",
  robots: { index: false },
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { tab } = await searchParams;
  redirect(
    typeof tab === "string"
      ? "/mypage?tab=" + encodeURIComponent(tab)
      : "/mypage",
  );
}
