"use client";
import styles from "./Activity.module.css";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useSyncExternalStore,
  useRef,
  useState,
} from "react";
import {
  Bell,
  History,
  Settings2,
  ArrowLeft,
  BookOpen,
  CloudOff,
} from "lucide-react";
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
function href(v: Entry) {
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
function useActivity(uid?: string) {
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

const desktopQuery = "(min-width: 1024px)";
function subscribeScreen(update: () => void) {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

type ActivityProps = { uid?: string; onNavigate?: () => void };
export function Activity(props: ActivityProps) {
  const desktop = useSyncExternalStore(
    subscribeScreen,
    () => window.matchMedia(desktopQuery).matches,
    () => false,
  );
  if (desktop === Boolean(props.onNavigate)) return null;
  return <ActivityContent {...props} />;
}

function ActivityContent({ uid, onNavigate }: ActivityProps) {
  const mobile = Boolean(onNavigate);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const { data, failed } = useActivity(uid);
  const [visits, setVisits] = useState<Visit[]>(() =>
    mobile && !uid ? localVisits() : [],
  );
  const [tab, setTab] = useState(mobile && uid ? "알림" : "최근 읽은 글");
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
  const [open, setOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const panelId = useId();
  const close = () => {
    setOpen(false);
    onNavigate?.();
  };
  useLayoutEffect(() => {
    panel.current?.toggleAttribute("inert", !open);
    if (!open) return;
    const align = () => {
      const base = wrapper.current?.getBoundingClientRect();
      const anchor = trigger.current?.getBoundingClientRect();
      const menu = panel.current;
      if (!base || !anchor || !menu) return;
      const left = Math.max(
        12,
        Math.min(
          anchor.right - menu.offsetWidth,
          document.documentElement.clientWidth - menu.offsetWidth - 12,
        ),
      );
      menu.style.left = left - base.left + "px";
      menu.style.maxHeight =
        Math.max(0, Math.min(480, window.innerHeight - base.bottom - 28)) +
        "px";
    };
    align();
    const outside = (e: Event) => {
      if (!wrapper.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    window.addEventListener("resize", align);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("resize", align);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open, tab]);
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
                  onClick={() => setConfirmClear(true)}
                >
                  기록 삭제
                </button>
              )}
            </div>
            {confirmClear && (
              <div className="mb-2 flex items-center justify-between gap-2 rounded-lg bg-neutral-100 p-3 text-xs dark:bg-white/10">
                <span>전체 기록을 삭제할까요?</span>
                <div className="flex shrink-0 gap-3">
                  <button onClick={() => setConfirmClear(false)}>취소</button>
                  <button
                    disabled={busy}
                    className="font-medium text-red-600"
                    onClick={() => {
                      setConfirmClear(false);
                      void change("history");
                    }}
                  >
                    삭제
                  </button>
                </div>
              </div>
            )}
            {!items.length && (!uid || data) && <EmptyActivity history />}
            {items
              .slice(0, mobile && !expanded.history ? 3 : undefined)
              .map((v) => (
                <a
                  onClick={close}
                  key={v.post_id}
                  href={
                    (v.path ?? href(v)) +
                    (v.progress > 0 && v.progress < 100
                      ? "?resume=" + v.progress
                      : "")
                  }
                  className="block rounded-md p-3 transition-colors duration-200 hover:bg-gray-100 dark:hover:bg-white/10"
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
                      {new Date(v.visited).toLocaleDateString("ko-KR")}
                    </span>
                    {v.progress === 100 ? "읽음" : v.progress + "% · 이어 읽기"}
                  </div>
                </a>
              ))}
          </>
        )}
        {tab === "알림" && data && (
          <>
            {!mobile && unread > 0 && (
              <button
                className="mb-2 ml-auto block rounded-lg px-2 py-1 text-xs font-medium transition-colors hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-white/10"
                disabled={busy || !unread}
                onClick={() => change("notifications/read")}
              >
                모두 읽음
              </button>
            )}
            {!data.notices.length && <EmptyActivity />}
            {data.notices
              .slice(0, mobile && !expanded.notices ? 3 : undefined)
              .map((n) => (
                <Link
                  key={n.id}
                  className="block rounded-md p-3 transition-colors duration-200 hover:bg-gray-100 dark:hover:bg-white/10"
                  href={
                    href(n) + (n.comment_id ? "#comment-" + n.comment_id : "")
                  }
                  onClick={() => {
                    close();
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
  const more = (name: string, count: number) =>
    count > 3 && (
      <button
        type="button"
        aria-expanded={!!expanded[name]}
        className="w-full rounded-lg py-2 text-xs font-medium text-gray-500 dark:text-gray-400 transition-colors hover:bg-gray-100 dark:hover:bg-white/10"
        onClick={() =>
          setExpanded((prev) => ({ ...prev, [name]: !prev[name] }))
        }
      >
        {expanded[name] ? "접기" : "전체 " + count + "개 보기"}
      </button>
    );
  if (mobile) {
    const tabs = uid ? ["알림", "최근 읽은 글"] : ["최근 읽은 글"];
    const current = tab === "수신 설정" ? "알림" : tab;
    return (
      <section
        aria-label="내 활동"
        className="mt-4 min-w-0 border-t border-gray-200 pt-4 text-sm text-gray-950 dark:border-white/10 dark:text-gray-100"
      >
        {uid ? (
          <div
            role="tablist"
            aria-label="활동 목록"
            className="flex rounded-xl bg-gray-100 p-1 dark:bg-white/[0.07]"
          >
            {tabs.map((name, index) => {
              const Icon = index === 0 ? Bell : History;
              const selected = current === name;
              return (
                <button
                  key={name}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={panelId}
                  id={panelId + index}
                  tabIndex={selected ? 0 : -1}
                  onKeyDown={(e) => {
                    if (
                      !["ArrowLeft", "ArrowRight", "Home", "End"].includes(
                        e.key,
                      )
                    )
                      return;
                    e.preventDefault();
                    const next =
                      e.key === "Home" ? 0 : e.key === "End" ? 1 : 1 - index;
                    document.getElementById(panelId + next)?.click();
                    document.getElementById(panelId + next)?.focus();
                  }}
                  onClick={() => {
                    setTab(name);
                    setConfirmClear(false);
                  }}
                  className={
                    "flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg px-1 text-sm font-semibold leading-5 transition-colors duration-200 " +
                    (selected
                      ? "bg-white text-gray-950 shadow-sm dark:bg-zinc-800 dark:text-white"
                      : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white")
                  }
                >
                  <Icon size={15} />
                  {name}
                  {index === 0 && unread > 0 && (
                    <span className="rounded-full bg-gray-900 px-1.5 text-[11px] leading-4 text-white dark:bg-white dark:text-gray-950">
                      {unread}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-2 px-2 text-sm font-semibold">
            <History size={16} />
            최근 읽은 글
          </div>
        )}
        <div
          id={panelId}
          role={uid ? "tabpanel" : undefined}
          aria-labelledby={uid ? panelId + tabs.indexOf(current) : undefined}
          key={tab}
          className="mt-3 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-200"
        >
          {status}
          {current === "알림" && data && (
            <div className="flex items-center justify-between px-2 text-xs text-gray-500 dark:text-gray-400">
              <button
                className="flex items-center gap-1 py-2 font-medium"
                onClick={() =>
                  setTab(tab === "수신 설정" ? "알림" : "수신 설정")
                }
              >
                {tab === "수신 설정" ? (
                  <ArrowLeft size={14} />
                ) : (
                  <Settings2 size={14} />
                )}
                {tab === "수신 설정" ? "알림 목록" : "수신 설정"}
              </button>
              {tab === "알림" && unread > 0 && (
                <button
                  disabled={busy}
                  onClick={() => change("notifications/read")}
                >
                  모두 읽음
                </button>
              )}
            </div>
          )}
          {content(tab)}
          {tab === "알림" && more("notices", data?.notices.length ?? 0)}
          {tab === "최근 읽은 글" && more("history", items.length)}
        </div>
      </section>
    );
  }

  return (
    <div ref={wrapper} className="relative z-20 flex items-center gap-1">
      {["최근 읽은 글", ...(uid ? ["알림"] : [])].map((name) => {
        const history = name === "최근 읽은 글";
        const active = open && history === (tab === "최근 읽은 글");
        return (
          <button
            key={name}
            type="button"
            aria-label={name}
            title={name}
            aria-expanded={active}
            aria-controls={panelId}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg text-[rgba(3,18,40,0.7)] transition-colors duration-300 hover:bg-white/40 hover:backdrop-blur-md dark:text-gray-200 dark:hover:bg-white/10 aria-expanded:bg-white/50 dark:aria-expanded:bg-white/10"
            onClick={(event) => {
              if (active) {
                close();
                return;
              }
              trigger.current = event.currentTarget;
              setConfirmClear(false);
              if (!uid) setVisits(localVisits());
              setTab(name);
              if (uid) void loadActivity(uid);
              setOpen(true);
            }}
          >
            {history ? <History size={20} /> : <Bell size={20} />}
            {!history && unread > 0 && (
              <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-gray-900 px-1 text-center text-[10px] font-semibold leading-4 text-white motion-safe:animate-in motion-safe:zoom-in-95 dark:bg-white dark:text-zinc-950">
                {unread}
              </span>
            )}
          </button>
        );
      })}
      <section
        id={panelId}
        ref={panel}
        aria-label={tab}
        aria-hidden={!open}
        data-open={open}
        className={
          styles.panel +
          " absolute right-0 top-full mt-2 flex w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-lg border text-left text-sm border-gray-200 bg-white text-gray-950 shadow-xl shadow-black/10 dark:border-white/10 dark:bg-zinc-950 dark:text-gray-50 dark:shadow-black/40"
        }
      >
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-neutral-200 px-4 dark:border-white/10">
          <span className="text-sm font-semibold">{tab}</span>
          {tab !== "최근 읽은 글" && (
            <button
              type="button"
              aria-label={tab === "알림" ? "수신 설정" : "알림으로 돌아가기"}
              className="rounded-md p-1.5 transition-colors hover:bg-neutral-100 dark:hover:bg-white/10"
              onClick={() => setTab(tab === "알림" ? "수신 설정" : "알림")}
            >
              {tab === "알림" ? (
                <Settings2 size={16} />
              ) : (
                <ArrowLeft size={16} />
              )}
            </button>
          )}
        </div>
        <div
          key={tab}
          className="min-h-0 overflow-y-auto overscroll-contain p-2 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-200 content-scrollbar"
        >
          {status}
          {content(tab)}
        </div>
      </section>
    </div>
  );
}
