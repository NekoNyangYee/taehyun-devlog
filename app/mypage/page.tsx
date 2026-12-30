import MyPage from "./MyPage";

export const metadata = {
  title: "마이페이지 | TaeHyun's Devlog",
  robots: { index: false },
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { tab } = await searchParams;
  return <MyPage requested={typeof tab === "string" ? tab : undefined} />;
}
