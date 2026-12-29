import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { useSyncExternalStore } from "react";

export function Highlight({ text, term }: { text: string; term: string }) {
  if (!term) return <>{text}</>;
  const parts = text.split(
    new RegExp("(" + term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"),
  );
  return (
    <>
      {parts.map((part, index) =>
        index % 2 ? (
          <mark
            key={index}
            className="rounded-sm bg-gray-200 px-0.5 font-semibold text-gray-950 dark:bg-white/20 dark:text-white"
          >
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

export function Match({
  post,
  term,
}: {
  post: { tags?: string[]; excerpt?: string | null };
  term: string;
}) {
  return (
    <>
      {!!post.tags?.length && (
        <div className="mt-1 truncate text-xs font-medium text-gray-500 dark:text-gray-400">
          <Highlight
            term={term}
            text={post.tags.map((t) => "#" + t).join(" ")}
          />
        </div>
      )}
      {post.excerpt && (
        <p className="mt-1 line-clamp-2 break-words text-xs leading-5 text-gray-600 dark:text-gray-400">
          <Highlight term={term} text={post.excerpt} />
        </p>
      )}
    </>
  );
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("recent-search", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("recent-search", callback);
  };
}

export function useRecent(uid?: string) {
  const key = "blog:search:" + (uid ?? "guest");
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null,
  );
  let recent: string[] = [];
  try {
    const values = JSON.parse(raw ?? "[]");
    if (Array.isArray(values))
      recent = values.filter((v) => typeof v === "string");
  } catch {}
  function remember(q: string) {
    const next = q ? [q, ...recent.filter((v) => v !== q)].slice(0, 6) : [];

    try {
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event("recent-search"));
    } catch {}
  }
  return { recent, remember };
}

export function Filters({
  categories,
  value,
  select,
  recent,
  choose,
  clear,
}: {
  categories: { id: number; name: string }[];
  value: string;
  select: (id: string) => void;
  recent: string[];
  choose: (s: string) => void;
  clear: () => void;
}) {
  return (
    <div className="mb-4 flex shrink-0 items-center gap-3 text-xs mx-6 sm:mx-8">
      <Select
        value={value || "all"}
        onValueChange={(v) => select(v === "all" ? "" : v)}
      >
        <SelectTrigger
          aria-label="검색 카테고리"
          className="h-9 w-32 shrink-0 gap-1 text-xs font-medium transition-colors rounded-xl border-0 bg-gray-100 hover:bg-gray-200 dark:bg-white/[0.07] dark:hover:bg-white/10"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="z-[60] max-h-64 rounded-lg bg-white dark:border-white/10 dark:bg-zinc-900">
          <SelectItem value="all">전체 카테고리</SelectItem>
          {categories.map((c) => (
            <SelectItem key={c.id} value={String(c.id)}>
              {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {!!recent.length && (
        <>
          <div
            aria-label="최근 검색어"
            className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-1 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
          >
            <span className="hidden shrink-0 text-gray-500 sm:block">최근</span>
            {recent.map((q) => (
              <button
                key={q}
                className="max-w-32 shrink-0 truncate rounded-lg px-2.5 py-1.5 font-medium transition-colors duration-200 bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-white/[0.07] dark:text-gray-200 dark:hover:bg-white/15"
                onClick={() => choose(q)}
              >
                {q}
              </button>
            ))}
          </div>
          <button
            aria-label="최근 검색어 지우기"
            className="shrink-0 text-gray-500 transition-colors hover:text-gray-950 dark:text-gray-400 dark:hover:text-white"
            onClick={clear}
          >
            지우기
          </button>
        </>
      )}
    </div>
  );
}
