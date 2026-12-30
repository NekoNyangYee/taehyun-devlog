"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Bell,
  Bookmark,
  History,
  LayoutDashboard,
  MessageSquare,
  Settings2,
  UserRound,
  ArrowUpRight,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@components/store/sessionStore";
import { useLoginModalStore } from "@components/store/loginModalStore";
import { LoginRequiredState } from "@components/components/LoginRequiredState";
import {
  ActivityPage,
  useActivity,
  href,
} from "@components/components/Activity";
import { useMyProfile } from "@components/queries/profileQueries";
import {
  bookmarkQueryKey,
  fetchBookmarksQueryFn,
  fetchPostsQueryFn,
  postsQueryKey,
} from "@components/queries/postQueries";
import {
  categoriesQueryKey,
  fetchCategoriesQueryFn,
} from "@components/queries/categoryQueries";
import BookmarkContent from "../bookmarks/_components/BookmarkContent";
import { Profile, Preferences, Comments, useComments } from "./Panels";

const sections = [
  ["dashboard", "대시보드", LayoutDashboard],
  ["notifications", "알림", Bell],
  ["history", "최근 읽은 글", History],
  ["bookmarks", "북마크", Bookmark],
  ["comments", "작성한 댓글", MessageSquare],
  ["profile", "프로필 관리", UserRound],
  ["settings", "환경 설정", Settings2],
] as const;
const panel =
  "rounded-2xl border border-black/10 bg-white/75 p-5 dark:border-white/10 dark:bg-zinc-900/80";
const path = (tab: string) => "/mypage?tab=" + tab;

export default function MyPage({ requested }: { requested?: string }) {
  const { session, isLoading } = useSessionStore();
  const login = useLoginModalStore((s) => s.open);
  const uid = session?.user.id;
  const activity = useActivity(uid);
  const unread = activity.data?.notices.filter((n) => !n.seen).length;
  const [tab, title] =
    sections.find(([id]) => id === requested) ?? sections[uid ? 0 : 2];
  if (isLoading)
    return (
      <div
        role="status"
        aria-label="마이페이지 불러오는 중"
        className="skeleton-bone my-10 h-48 rounded-xl"
      />
    );
  return (
    <div className="my-8 grid items-start gap-6 text-gray-950 dark:text-gray-100 lg:my-12 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
      <aside className="min-w-0 lg:sticky lg:top-24">
        <h1 className="mb-5 text-2xl font-bold tracking-tight">마이페이지</h1>
        <nav
          aria-label="마이페이지"
          className="flex flex-wrap gap-1.5 lg:flex-col"
        >
          {sections.map(([id, label, Icon]) => (
            <Link
              key={id}
              href={path(id)}
              aria-current={tab === id ? "page" : undefined}
              className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-600 hover:bg-black/5 aria-[current=page]:bg-blue-50 aria-[current=page]:text-blue-700 dark:text-gray-300 dark:hover:bg-white/5 dark:aria-[current=page]:bg-blue-400/15 dark:aria-[current=page]:text-blue-300 lg:py-3"
            >
              <Icon size={17} />
              {label}
              {id === "notifications" && !!unread && (
                <span className="ml-auto rounded-full bg-blue-600 px-2 text-xs leading-5 text-white">
                  {unread}
                </span>
              )}
            </Link>
          ))}
        </nav>
      </aside>
      <section key={tab + (uid ?? "guest")} className="min-w-0">
        <h2 className="mb-6 text-xl font-bold lg:text-2xl">{title}</h2>
        {tab === "history" ? (
          <ActivityPage page="history" />
        ) : tab === "settings" ? (
          <Preferences uid={uid} />
        ) : !uid ? (
          <LoginRequiredState onLoginClick={login} />
        ) : tab === "notifications" ? (
          <ActivityPage page="notifications" />
        ) : tab === "bookmarks" ? (
          <BookmarkContent />
        ) : tab === "comments" ? (
          <Comments uid={uid} />
        ) : tab === "profile" ? (
          <Profile uid={uid} />
        ) : (
          <Dashboard uid={uid} />
        )}
      </section>
    </div>
  );
}

function Dashboard({ uid }: { uid: string }) {
  const { session } = useSessionStore();
  const profile = useMyProfile(uid);
  const { data, failed } = useActivity(uid);
  const comments = useComments(uid, 1);
  const bookmarks = useQuery({
    queryKey: bookmarkQueryKey(uid),
    queryFn: () => fetchBookmarksQueryFn(uid),
  });
  const posts = useQuery({
    queryKey: postsQueryKey,
    queryFn: fetchPostsQueryFn,
    enabled: !!bookmarks.data?.length,
  });
  const categories = useQuery({
    queryKey: categoriesQueryKey,
    queryFn: fetchCategoriesQueryFn,
    enabled: !!bookmarks.data?.length,
  });
  const reading = data?.history
    .filter((v) => v.progress > 0 && v.progress < 100)
    .slice(0, 3);
  const stats = [
    ["history", "최근 읽은 글", data?.history.length],
    ["bookmarks", "북마크", bookmarks.data?.length],
    ["comments", "작성한 댓글", comments.data?.meta.total],
  ] as const;
  const saved = bookmarks.data?.slice(0, 3).flatMap((id) => {
    const post = posts.data?.find((p) => p.id === id);
    return post
      ? [
          {
            title: post.title,
            url: href({
              post_id: id,
              slug: post.slug,
              title: post.title,
              category:
                categories.data?.find((c) => c.id === post.category_id)?.name ??
                null,
            }),
          },
        ]
      : [];
  });
  const lists = [
    {
      id: "notifications",
      title: "최근 알림",
      rows: data?.notices
        .slice(0, 3)
        .map((n) => ({
          title: n.title,
          url: path("notifications"),
          unread: !n.seen,
        })),
    },
    {
      id: "bookmarks",
      title: "최근 북마크",
      rows: saved?.length && !categories.data ? undefined : saved,
    },
  ];
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-gradient-to-br from-blue-50 to-slate-100 p-6 dark:from-blue-950 dark:to-zinc-900">
        <Image
          unoptimized
          src={
            profile.data?.profile_image ||
            session?.user.user_metadata.avatar_url ||
            "/default.png"
          }
          width={64}
          height={64}
          alt=""
          className="h-16 w-16 rounded-full object-cover"
        />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-bold">
            {profile.data?.nickname ||
              session?.user.user_metadata.name ||
              "회원"}
            님, 안녕하세요.
          </h3>
          <p className="truncate text-sm text-metricsText">
            {session?.user.email}
          </p>
          {profile.data?.bio && (
            <p className="mt-2 break-words text-sm">{profile.data.bio}</p>
          )}
        </div>
        <Link
          href={path("profile")}
          className="rounded-lg bg-white px-3 py-2 text-sm font-medium shadow-sm dark:bg-white/10"
        >
          프로필 수정
        </Link>
      </div>
      {(failed ||
        [profile, bookmarks, comments, posts, categories].some(
          (q) => q.isError,
        )) && (
        <p role="alert">
          일부 활동을 불러오지 못했어요. 페이지를 새로고침해 주세요.
        </p>
      )}
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {stats.map(([id, label, count]) => (
          <Link key={id} className={panel + " !px-3 sm:!px-5"} href={path(id)}>
            <span className="text-xs text-metricsText sm:text-sm">{label}</span>
            <strong className="mt-2 block text-2xl">{count ?? "—"}</strong>
          </Link>
        ))}
      </div>
      <section className={panel}>
        <Link
          href={path("history")}
          className="flex items-center justify-between font-semibold"
        >
          이어 읽기
          <ArrowUpRight size={17} />
        </Link>
        {reading?.map((v) => (
          <a
            key={v.post_id}
            href={href(v) + "?resume=" + v.progress}
            className="mt-5 block text-sm"
          >
            <span className="flex justify-between gap-4">
              <span className="truncate">{v.title}</span>
              {v.progress}%
            </span>
            <span className="mt-2 block h-1 rounded-full bg-gray-200 dark:bg-white/10">
              <span
                className="block h-full rounded-full bg-blue-500"
                style={{ width: v.progress + "%" }}
              />
            </span>
          </a>
        ))}
        {reading?.length === 0 && (
          <p className="mt-4 text-sm text-metricsText">
            읽다 멈춘 글이 여기에 표시돼요.
          </p>
        )}
      </section>
      <div className="grid gap-5 md:grid-cols-2">
        {lists.map((list) => (
          <section key={list.id} className={panel + " min-w-0"}>
            <Link
              href={path(list.id)}
              className="flex items-center justify-between font-semibold"
            >
              {list.title}
              <ArrowUpRight size={17} />
            </Link>
            {list.rows?.map((row, i) => (
              <Link
                key={i}
                className="mt-4 block truncate text-sm hover:underline"
                href={row.url}
              >
                {"unread" in row && row.unread === true && (
                  <span className="mr-2 inline-block h-2 w-2 rounded-full bg-blue-500" />
                )}
                {row.title}
              </Link>
            ))}
            {list.rows?.length === 0 && (
              <p className="mt-4 text-sm text-metricsText">
                아직 내역이 없어요.
              </p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
