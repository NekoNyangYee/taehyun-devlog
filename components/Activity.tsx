"use client";
import { useAppAlertDialog } from "@components/components/AppAlertDialogProvider";
import { useSessionStore } from "@components/store/sessionStore";

import { useEffect, useSyncExternalStore, useState } from "react";
import { Bell, Settings2, Search, BookOpen, CloudOff } from "lucide-react";
import { Switch } from "./ui/switch";
import Link from "next/link";
import { blogApi } from "@components/lib/blogApi";
async function request<T>(
  uid: string,
  path: string,
  method?: "PUT" | "DELETE",
  body?: object,
) {
  return (await blogApi<{ data: T }>(path, { userId: uid, method, body })).data;
}
export function href(v: Entry) {
  return (
    "/articles/" +
    encodeURIComponent((v.category || "uncategorized").toLowerCase()) +
    "/" +
    v.slug
  );
}

type Entry = {
  post_id: number;
  title: string;
  slug: string;
  category: string | null;
};
type Visit = Entry & { progress: number; visited: string; path?: string };
type Notice = Entry & {
  id: number;
  kind: string;
  seen: boolean;
  created: string;
  comment_id: number | null;
};
const labels = {
  replies: "댓글 및 답글",
  publications: "새 글",
  updates: "북마크한 글 수정",
};
const kinds: Record<string, string> = {
  reply: "내 댓글에 답글이 달렸어요",
  comment: "내 글에 댓글이 달렸어요",
  publication: "새 글이 발행됐어요",
  update: "저장한 글이 수정됐어요",
};
type Settings = Record<keyof typeof labels, boolean>;
type Data = { history: Visit[]; notices: Notice[]; preferences: Settings };
const ttl = 60_000;
type Snapshot = { data?: Data; failed?: boolean; loading?: boolean };
const initial: Snapshot = {};
const listeners = new Set<() => void>();
let owner: string | undefined;
let snapshot: Snapshot = initial;
let updated = 0;
let revision = 0;
function subscribeActivity(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function publish(next: Snapshot) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}
function patchActivity(uid: string, transform: (current: Data) => Data) {
  if (owner !== uid || !snapshot.data) return;
  revision++;
  publish({ data: transform(snapshot.data) });
}
async function loadActivity(uid: string, force = false) {
  if (owner !== uid) {
    owner = uid;
    updated = 0;
    snapshot = initial;
  }
  if (snapshot.loading || (!force && Date.now() - updated < ttl)) return;
  const token = ++revision;
  publish({ data: snapshot.data, loading: true });
  try {
    const result = await request<Data>(uid, "activity");
    if (token !== revision) return;
    updated = Date.now();
    publish({ data: result });
  } catch (error) {
    if (token !== revision) return;
    const status = (error as { status?: number })?.status;
    updated = 0;
    publish({
      failed: true,
      data: status === 401 || status === 403 ? undefined : snapshot.data,
    });
  }
}
export function useActivity(uid?: string) {
  const state = useSyncExternalStore(
    subscribeActivity,
    () => (uid && owner === uid ? snapshot : initial),
    () => initial,
  );
  useEffect(() => {
    if (!uid) return;
    const refresh = () => {
      if (!document.hidden) void loadActivity(uid);
    };
    refresh();
    const timer = window.setInterval(refresh, ttl);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [uid]);
  return state;
}

function EmptyActivity({ history = false }: { history?: boolean }) {
  const Icon = history ? BookOpen : Bell;
  return (
    <div className="mx-1 my-2 flex items-center gap-3 rounded-xl bg-gray-50 px-3 py-4 dark:bg-white/[0.05]">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-gray-500 shadow-sm ring-1 ring-black/5 dark:bg-white/10 dark:text-gray-300">
        <Icon size={17} />
      </span>
      <div>
        <div className="text-sm font-medium">
          {history ? "아직 읽은 글이 없어요" : "새 알림이 없어요"}
        </div>
        <div className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
          {history
            ? "읽던 글을 여기서 이어 볼 수 있어요."
            : "댓글과 답글이 도착하면 알려드릴게요."}
        </div>
      </div>
    </div>
  );
}
function ActivitySkeleton() {
  return (
    <div
      role="status"
      aria-label="활동 불러오는 중"
      className="space-y-4 px-3 py-4"
    >
      {[0, 1].map((i) => (
        <div className="flex items-center gap-3" key={i}>
          <div className="skeleton-bone h-8 w-8 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="skeleton-bone h-3 w-3/4 rounded" />
            <div className="skeleton-bone h-2 w-2/5 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export const trackingKey = (uid?: string) =>
  "blog:reading:disabled:" + (uid ?? "guest");
const guestKey = "blog:guest:history";
function localVisits(): Visit[] {
  try {
    return JSON.parse(localStorage.getItem(guestKey) || "[]").filter(
      (v: Visit) => v.path?.startsWith("/articles/"),
    );
  } catch {
    return [];
  }
}

export function useReading(
  id: number | undefined,
  title: string | undefined,
  uid?: string,
) {
  useEffect(() => {
    const article = document.getElementById("reading-body");
    if (!article || !id || !title) return;
    try {
      if (localStorage.getItem(trackingKey(uid)) === "1") return;
    } catch {
      return;
    }
    const pane = article.closest<HTMLElement>("[data-reading-scroll]");
    const target = pane ?? window;
    const resume = Number(new URLSearchParams(location.search).get("resume"));
    const height = () => pane?.clientHeight ?? window.innerHeight;
    const offset = () =>
      article.getBoundingClientRect().top -
      (pane?.getBoundingClientRect().top ?? 0);
    const distance = () => Math.max(0, article.offsetHeight - height() + 100);
    const restore = () => {
      if (resume > 0 && resume <= 100)
        target.scrollBy({
          top: offset() - 100 + (distance() * resume) / 100,
          behavior: "instant",
        });
    };
    const frame = requestAnimationFrame(restore);
    const guestPath = location.pathname;
    let last = -1;
    let cleared = false;
    let timer: number;
    const save = () => {
      try {
        if (localStorage.getItem(trackingKey(uid)) === "1") return;
      } catch {
        return;
      }
      if (cleared || !article.isConnected) return;
      const progress = distance()
        ? Math.min(
            100,
            Math.max(0, Math.round(((100 - offset()) * 100) / distance())),
          )
        : 100;
      if (last === progress) return;
      last = progress;
      if (uid) {
        void request(uid, "history/" + id, "PUT", { progress })
          .then(() => {
            if (owner !== uid) return;
            const previous = snapshot.data?.history.find(
              (v) => v.post_id === id,
            );
            if (!previous) {
              updated = 0;
              void loadActivity(uid);
              return;
            }
            patchActivity(uid, (old) => ({
              ...old,
              history: [
                { ...previous, progress, visited: new Date().toISOString() },
                ...old.history.filter((v) => v.post_id !== id),
              ],
            }));
          })
          .catch(() => {
            last = -1;
          });
      } else {
        const item = {
          post_id: id,
          title,
          progress,
          visited: new Date().toISOString(),
          path: guestPath,
        };
        try {
          localStorage.setItem(
            guestKey,
            JSON.stringify(
              [item, ...localVisits().filter((v) => v.post_id !== id)].slice(
                0,
                30,
              ),
            ),
          );
        } catch {}
      }
    };
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(save, 450);
    };
    const clear = () => {
      cleared = true;
    };
    schedule();
    window.addEventListener("history-cleared", clear);
    window.addEventListener("pagehide", save);
    target.addEventListener("scroll", schedule);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener("history-cleared", clear);
      window.removeEventListener("pagehide", save);
      target.removeEventListener("scroll", schedule);
    };
  }, [id, title, uid]);
}

export function useUnreadCount(uid?: string) {
  return useActivity(uid).data?.notices.filter((n) => !n.seen).length ?? 0;
}

export function ActivityPage({
  page,
}: {
  page: "history" | "notifications" | "settings";
}) {
  const { session, isLoading } = useSessionStore();
  if (isLoading) return <ActivitySkeleton />;
  const uid = session?.user.id;
  return (
    <ActivityContent key={page + (uid ?? "guest")} page={page} uid={uid} />
  );
}

function period(date: string, today: Date) {
  const value = new Date(date);
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const age = (day(today) - day(value)) / 86400000;
  if (age <= 0) return "오늘";
  if (age === 1) return "어제";
  return age <= (today.getDay() + 6) % 7 ? "이번 주" : "이전 기록";
}

function ActivityContent({
  uid,
  page,
}: {
  uid?: string;
  page: "history" | "notifications" | "settings";
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("전체");
  const [settings, setSettings] = useState(false);
  const { data, failed } = useActivity(uid);
  const [visits, setVisits] = useState<Visit[]>(() =>
    page === "history" && !uid ? localVisits() : [],
  );
  const tab = page === "notifications" ? "알림" : "최근 읽은 글";
  useEffect(() => {
    if (page !== "history" || uid) return;
    const refresh = () => setVisits(localVisits());
    window.addEventListener("storage", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [page, uid]);
  const [writeError, setWriteError] = useState(false);
  const error = failed || writeError;
  const [busy, setBusy] = useState(false);
  async function change(path: string, body?: Settings) {
    setBusy(true);
    try {
      if (uid)
        await request(uid, path, path === "history" ? "DELETE" : "PUT", body);
      else {
        localStorage.removeItem(guestKey);
        setVisits([]);
      }
      if (path === "history")
        window.dispatchEvent(new Event("history-cleared"));
      if (uid)
        patchActivity(uid, (old) => {
          if (path === "history") return { ...old, history: [] };
          if (body) return { ...old, preferences: body };
          const id = Number(path.split("nid=")[1]);
          return {
            ...old,
            notices: old.notices.map((n) =>
              !id || id === n.id ? { ...n, seen: true } : n,
            ),
          };
        });
      setWriteError(false);
    } catch {
      setWriteError(true);
    } finally {
      setBusy(false);
    }
  }
  const items = uid ? (data?.history ?? []) : visits;
  const unread = data?.notices.filter((n) => !n.seen).length ?? 0;
  const { showConfirm } = useAppAlertDialog();
  const status = (
    <>
      {error && (
        <div
          role="alert"
          className="my-2 flex items-center gap-2 rounded-xl bg-gray-50 p-3 text-xs dark:bg-white/[0.06]"
        >
          <CloudOff size={17} className="shrink-0 text-gray-500" />
          <span className="flex-1 leading-5">
            {writeError
              ? "변경을 저장하지 못했어요."
              : data
                ? "최신 정보를 불러오지 못해 이전 목록을 표시합니다."
                : "목록을 불러오지 못했어요."}
          </span>
          <button
            className="rounded-lg bg-white px-2 py-1.5 font-medium shadow-sm dark:bg-white/10"
            onClick={() => {
              setWriteError(false);
              if (uid) void loadActivity(uid, true);
            }}
          >
            {writeError ? "확인" : "다시 시도"}
          </button>
        </div>
      )}
      {uid && !data && !error && <ActivitySkeleton />}
    </>
  );
  const history = tab === "최근 읽은 글";
  const today = new Date();
  const heading = (date: string, previous?: string) => {
    const group = period(date, today);
    if (previous && period(previous, today) === group) return null;
    return (
      <h2 className="mb-2 mt-7 px-2 text-sm font-semibold text-gray-500 dark:text-gray-400">
        {group}
      </h2>
    );
  };
  const needle = query.trim().toLowerCase();
  const matches = items.filter(
    (v) =>
      (v.title + " " + (v.category ?? "")).toLowerCase().includes(needle) &&
      (filter === "전체" ||
        (filter === "다 읽은 글" ? v.progress === 100 : v.progress < 100)),
  );
  const notices = data?.notices.filter((n) => filter === "전체" || !n.seen);
  const content = (tab: string) =>
    uid && !data ? null : (
      <>
        {" "}
        {tab === "최근 읽은 글" && (
          <>
            <div className="mb-2 flex items-center justify-between gap-2 px-2 py-1 text-xs text-gray-500 dark:text-gray-400">
              <span>
                {uid ? "계정에 저장된 최근 30개" : "이 기기에 저장된 최근 30개"}
              </span>
              {!!items.length && (
                <button
                  disabled={busy}
                  className="font-medium transition-colors hover:text-red-600 disabled:opacity-50"
                  onClick={async () => {
                    if (
                      await showConfirm({
                        title: "읽은 기록을 삭제할까요?",
                        description:
                          "저장된 모든 읽기 기록이 삭제됩니다. 삭제 후에는 복구할 수 없어요.",
                        confirmLabel: "삭제",
                        variant: "destructive",
                      })
                    )
                      void change("history");
                  }}
                >
                  기록 삭제
                </button>
              )}
            </div>
            {!items.length && (!uid || data) && <EmptyActivity history />}
            {!!items.length && !matches.length && (
              <p className="py-12 text-center">조건에 맞는 글이 없어요.</p>
            )}
            {matches.map((v, i) => (
              <div key={v.post_id}>
                {heading(v.visited, matches[i - 1]?.visited)}
                <a
                  href={
                    (v.path ?? href(v)) +
                    (v.progress > 0 && v.progress < 100
                      ? "?resume=" + v.progress
                      : "")
                  }
                  className="mb-2 block rounded-xl border border-black/10 bg-white/60 p-5 transition hover:bg-gray-50 dark:border-white/10 dark:bg-white/[.03] dark:hover:bg-white/10"
                >
                  <strong className="line-clamp-2 font-semibold tracking-tight">
                    {v.title}
                  </strong>
                  <div className="my-2 h-1 overflow-hidden rounded-full bg-gray-100 dark:bg-white/10">
                    <div
                      className="h-full rounded-full bg-gray-900 transition-[width] duration-300 dark:bg-gray-100"
                      style={{ width: v.progress + "%" }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>
                      {v.category && v.category + " · "}
                      {new Date(v.visited).toLocaleDateString("ko-KR")}
                    </span>
                    {v.progress === 100 ? "읽음" : v.progress + "% · 이어 읽기"}
                  </div>
                </a>
              </div>
            ))}
          </>
        )}
        {tab === "알림" && data && (
          <>
            {unread > 0 && (
              <button
                className="mb-2 ml-auto block rounded-lg px-2 py-1 text-xs font-medium transition-colors hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-white/10"
                disabled={busy || !unread}
                onClick={() => change("notifications/read")}
              >
                모두 읽음
              </button>
            )}
            {!data.notices.length && <EmptyActivity />}
            {!!data.notices.length && !notices?.length && (
              <p className="py-12 text-center">읽지 않은 알림이 없어요.</p>
            )}
            {notices?.map((n, i) => (
              <div key={n.id}>
                {heading(n.created, notices[i - 1]?.created)}
                <Link
                  className="mb-2 block rounded-xl border border-black/10 bg-white/60 p-5 transition hover:bg-gray-50 dark:border-white/10 dark:bg-white/[.03] dark:hover:bg-white/10"
                  href={
                    href(n) + (n.comment_id ? "#comment-" + n.comment_id : "")
                  }
                  onClick={() => {
                    if (!n.seen) void change("notifications/read?nid=" + n.id);
                  }}
                >
                  <div
                    className={
                      n.seen
                        ? "text-gray-500 dark:text-gray-400"
                        : "flex items-center gap-2 font-semibold before:h-1.5 before:w-1.5 before:rounded-full before:bg-current"
                    }
                  >
                    {kinds[n.kind]}
                  </div>
                  <p className="my-1 line-clamp-2 text-sm">{n.title}</p>
                  <small className="text-xs text-gray-500 dark:text-gray-400">
                    {new Date(n.created).toLocaleString("ko-KR")}
                  </small>
                </Link>
              </div>
            ))}
          </>
        )}
        {tab === "수신 설정" &&
          data &&
          (Object.keys(labels) as (keyof Settings)[]).map((k) => (
            <label
              key={k}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-4 font-medium transition-colors hover:bg-gray-100 dark:hover:bg-white/10"
            >
              {labels[k]}
              <Switch
                aria-label={labels[k]}
                disabled={busy}
                checked={data.preferences[k]}
                onCheckedChange={(checked) =>
                  change("notifications/settings", {
                    ...data.preferences,
                    [k]: checked,
                  })
                }
              />
            </label>
          ))}
      </>
    );
  if (page === "settings")
    return (
      <>
        {status}
        {uid && content("수신 설정")}
      </>
    );
  return (
    <>
      {!history && !uid ? (
        <p>로그인하면 알림을 확인할 수 있어요.</p>
      ) : (
        <>
          {history && (
            <label className="mb-4 flex items-center gap-3 rounded-xl border border-black/10 px-4 focus-within:ring-2 focus-within:ring-blue-500 dark:border-white/15">
              <Search size={17} />
              <input
                type="search"
                aria-label="읽은 글 검색"
                placeholder="읽은 글 검색"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full bg-transparent py-3 text-sm outline-none"
              />
            </label>
          )}
          <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
            {(history
              ? ["전체", "읽는 중", "다 읽은 글"]
              : ["전체", "읽지 않음"]
            ).map((name) => (
              <button
                key={name}
                aria-pressed={filter === name}
                onClick={() => setFilter(name)}
                className="rounded-full bg-black/5 px-3.5 py-2 font-medium aria-pressed:bg-gray-900 aria-pressed:text-white dark:bg-white/10 dark:aria-pressed:bg-white dark:aria-pressed:text-gray-900"
              >
                {name}
              </button>
            ))}
            {!history && data && (
              <button
                className="ml-auto flex items-center gap-1 py-2"
                aria-expanded={settings}
                onClick={() => setSettings(!settings)}
              >
                <Settings2 size={16} /> 수신 설정
              </button>
            )}
          </div>
          {status}
          {settings && (
            <div className="mb-5 rounded-xl bg-black/5 p-2 text-sm dark:bg-white/5">
              {content("수신 설정")}
            </div>
          )}
          {content(tab)}
        </>
      )}
    </>
  );
}
