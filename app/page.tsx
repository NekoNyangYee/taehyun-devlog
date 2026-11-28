import HomeContent from "./(home)/_components/HomeContent";

/**
 * 홈 페이지 (Server Component)
 * - 조립자 역할
 * - Client Component를 렌더링
 */
export default function Home() {
  return (
    <div className="flex flex-col w-full">
      <HomeContent />
    </div>
  );
}
