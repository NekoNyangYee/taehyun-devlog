"use client";
import { useAppAlertDialog } from "@components/components/AppAlertDialogProvider";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Camera } from "lucide-react";
import { useSessionStore } from "@components/store/sessionStore";
import {
  uploadImageToCloudinary,
  validateImageFile,
} from "@components/lib/util/cloudinary";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { blogApi, BlogApiError, type Listing } from "@components/lib/blogApi";
import { useMyProfile } from "@components/queries/profileQueries";
import {
  deleteCommentMutationFn,
  updateCommentMutationFn,
} from "@components/queries/commentQueries";
import {
  ActivityPage,
  href,
  trackingKey,
} from "@components/components/Activity";
import { Switch } from "@components/components/ui/switch";
import ThemeCards from "./ThemeCards";
import type { CommentRow } from "@components/types/comment";

const card =
  "rounded-2xl border border-black/10 bg-white/70 p-5 dark:border-white/10 dark:bg-zinc-900";
const field =
  "mt-2 block w-full rounded-xl border border-black/15 bg-transparent px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 dark:border-white/20";
const primary =
  "rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50";

export function Profile({ uid }: { uid: string }) {
  const profile = useMyProfile(uid);
  const client = useQueryClient();
  const metadata = useSessionStore((s) => s.session?.user.user_metadata);
  const fallback = metadata?.avatar_url || metadata?.picture || "/default.png";
  const picker = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(
    null,
  );
  const [resetPhoto, setResetPhoto] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [checking, setChecking] = useState(false);
  const uploaded = useRef<{ file: File; url: string } | null>(null);
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.preview);
    },
    [photo],
  );
  async function selectPhoto(file?: File) {
    if (!file) return;
    setPhotoError("");
    const validation = validateImageFile(file);
    if (!validation.isValid) {
      setPhotoError(validation.error ?? "이미지 파일을 확인해 주세요.");
      return;
    }
    setChecking(true);
    const preview = URL.createObjectURL(file);
    try {
      const image = new window.Image();
      image.src = preview;
      await image.decode();
      setPhoto({ file, preview });
      setResetPhoto(false);
    } catch {
      URL.revokeObjectURL(preview);
      setPhotoError("이미지를 열 수 없어요. 다른 사진을 선택해 주세요.");
    } finally {
      setChecking(false);
    }
  }
  const save = useMutation({
    mutationFn: async (fields: { nickname: string; bio: string | null }) => {
      if (photo && uploaded.current?.file !== photo.file) {
        const { url } = await uploadImageToCloudinary(photo.file, "avatar");
        uploaded.current = { file: photo.file, url };
      }
      const body = {
        ...fields,
        ...(photo
          ? { profile_image: uploaded.current?.url }
          : resetPhoto
            ? { profile_image: null }
            : {}),
      };
      return blogApi<{ data: NonNullable<typeof profile.data> }>("me/profile", {
        userId: uid,
        method: "PATCH",
        body,
      });
    },
    onSuccess: ({ data }) => {
      client.setQueryData(["member", uid, "profile"], data);
      setPhoto(null);
      setResetPhoto(false);
      uploaded.current = null;
    },
  });
  if (profile.error) return <p role="alert">{profile.error.message}</p>;
  if (!profile.data) return <p>프로필을 불러오는 중입니다.</p>;
  return (
    <form
      className={card + " max-w-2xl space-y-6 text-sm font-medium"}
      onChange={() => {
        if (!save.isPending) save.reset();
      }}
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const value = (key: string) => String(form.get(key) ?? "").trim();
        save.mutate({
          nickname: value("nickname"),
          bio: value("bio") || null,
        });
      }}
    >
      <fieldset disabled={save.isPending} className="space-y-5">
        <div className="flex items-center gap-4 border-b border-black/10 pb-6 dark:border-white/10">
          <button
            type="button"
            disabled={checking}
            aria-label="프로필 사진 변경"
            onClick={() => picker.current?.click()}
            className="relative shrink-0 rounded-full"
          >
            <Image
              unoptimized
              width={96}
              height={96}
              alt={photo ? "선택한 프로필 사진 미리보기" : "프로필 사진"}
              src={
                photo?.preview ||
                (!resetPhoto && profile.data.profile_image) ||
                fallback
              }
              className="h-24 w-24 rounded-full object-cover ring-1 ring-black/10 dark:ring-white/15"
            />
            <span className="absolute bottom-0 right-0 rounded-full bg-gray-950 p-2 text-white ring-2 ring-white dark:bg-white dark:text-gray-950 dark:ring-zinc-900">
              <Camera size={16} />
            </span>
          </button>
          <div className="min-w-0 flex-1 space-y-2">
            <p className="break-words text-lg font-bold">
              {profile.data.nickname ||
                metadata?.full_name ||
                metadata?.name ||
                "사용자"}
            </p>
            <input
              hidden
              ref={picker}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                void selectPhoto(file);
              }}
            />
            <div className="flex flex-wrap items-center gap-3 empty:hidden">
              {photo || resetPhoto ? (
                <button
                  type="button"
                  disabled={checking}
                  onClick={() => {
                    setPhoto(null);
                    setResetPhoto(false);
                    setPhotoError("");
                    save.reset();
                  }}
                >
                  변경 취소
                </button>
              ) : (
                profile.data.profile_image && (
                  <button
                    type="button"
                    disabled={checking}
                    onClick={() => {
                      setResetPhoto(true);
                      setPhotoError("");
                      save.reset();
                    }}
                  >
                    기본 사진으로
                  </button>
                )
              )}
            </div>
            <p className="text-xs text-metricsText">
              JPG, PNG, GIF, WebP · 최대 5MB
            </p>
            {(photo || resetPhoto) && (
              <p className="text-xs text-blue-600 dark:text-blue-400">
                저장하면 새 사진이 적용됩니다.
              </p>
            )}
            {photoError && (
              <p role="alert" className="text-xs text-red-500">
                {photoError}
              </p>
            )}
          </div>
        </div>
        <label className="block">
          닉네임
          <input
            className={field}
            name="nickname"
            required
            pattern=".*\S.*"
            maxLength={80}
            defaultValue={profile.data.nickname ?? ""}
          />
        </label>
        <label className="block">
          자기소개
          <textarea
            name="bio"
            rows={4}
            maxLength={280}
            className={field}
            defaultValue={profile.data.bio ?? ""}
            placeholder="관심 있는 분야를 소개해 주세요. (최대 280자)"
          />
        </label>
      </fieldset>
      <div className="flex items-center gap-4">
        <button className={primary} disabled={save.isPending || checking}>
          {save.isPending ? "저장 중…" : "변경사항 저장"}
        </button>
        <p role="status">
          {save.isSuccess ? "저장했어요." : save.error?.message}
        </p>
      </div>
    </form>
  );
}

export function Preferences({ uid }: { uid?: string }) {
  const [tracking, setTracking] = useState(() => {
    try {
      return localStorage.getItem(trackingKey(uid)) !== "1";
    } catch {
      return false;
    }
  });
  const [error, setError] = useState(false);
  return (
    <div className="max-w-2xl space-y-5">
      <section className={card}>
        <h3 className="font-semibold">화면 테마</h3>
        <ThemeCards />
      </section>
      <section className={card}>
        <label className="flex items-center justify-between gap-4 font-semibold">
          읽기 기록 저장
          <Switch
            checked={tracking}
            onCheckedChange={(checked) => {
              try {
                localStorage.setItem(trackingKey(uid), checked ? "0" : "1");
                setTracking(checked);
                setError(false);
              } catch {
                setError(true);
              }
            }}
          />
        </label>
        <p className="mt-2 text-sm text-metricsText">
          이 브라우저에서 방문한 글과 읽은 위치를 저장합니다. 꺼도 이전 기록은
          유지됩니다.
        </p>
        {error && <p role="alert">브라우저 저장 권한을 확인해 주세요.</p>}
      </section>
      {uid && (
        <section className={card}>
          <h3 className="mb-2 font-semibold">알림 수신 설정</h3>
          <ActivityPage page="settings" />
        </section>
      )}
    </div>
  );
}

type Mine = CommentRow & {
  title: string;
  slug: string;
  category: string | null;
};
export function useComments(uid: string, page: number) {
  return useQuery({
    queryKey: ["member", uid, "my-comments", page],
    queryFn: () =>
      blogApi<Listing<Mine>>("me/comments?page_size=10&page=" + page, {
        userId: uid,
      }),
  });
}
export function Comments({ uid }: { uid: string }) {
  const [page, setPage] = useState(1);
  const { data, error } = useComments(uid, page);
  const client = useQueryClient();
  const [edit, setEdit] = useState<Mine | null>(null);
  const { showConfirm } = useAppAlertDialog();
  const change = useMutation({
    mutationFn: async ({ row, remove }: { row: Mine; remove: boolean }) => {
      const args = { id: row.id, userId: uid };
      if (remove) await deleteCommentMutationFn(args);
      else
        await updateCommentMutationFn({ ...args, content: row.content.trim() });
    },
    onSuccess: async (_, { remove }) => {
      if (remove && data?.data.length === 1 && page > 1) setPage(page - 1);
      setEdit(null);

      await Promise.all(
        [
          ["member", uid, "my-comments"],
          ["member", uid, "comments"],
          ["comments"],
        ].map((queryKey) => client.invalidateQueries({ queryKey })),
      );
    },
  });
  if (error) return <p role="alert">{error.message}</p>;
  if (!data) return <p>댓글을 불러오는 중입니다.</p>;
  if (!data.data.length)
    return <p className={card}>아직 작성한 댓글이 없어요.</p>;
  return (
    <fieldset disabled={change.isPending} className="min-w-0 space-y-4 text-sm">
      {data.data.map((row) => (
        <article key={row.id} className={card}>
          <Link
            className="block truncate font-semibold hover:underline"
            href={href(row) + "#comment-" + row.id}
          >
            {row.title}
          </Link>
          <p className="mt-1 text-xs text-metricsText">
            {row.parent_id ? "답글" : "댓글"} ·{" "}
            {row.created_at && new Date(row.created_at).toLocaleString("ko-KR")}
          </p>
          {edit?.id === row.id ? (
            <>
              <textarea
                aria-label="댓글 내용"
                className={field}
                maxLength={20000}
                rows={4}
                value={edit.content}
                onChange={(e) => setEdit({ ...edit, content: e.target.value })}
              />
              <div className="mt-3 flex gap-4">
                <button onClick={() => setEdit(null)}>취소</button>
                <button
                  className={primary}
                  disabled={!edit.content.trim()}
                  onClick={() => change.mutate({ row: edit, remove: false })}
                >
                  저장
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="my-4 whitespace-pre-wrap break-words">
                {row.content}
              </p>
              <div className="flex gap-4">
                <button
                  onClick={() => {
                    change.reset();
                    setEdit(row);
                  }}
                >
                  수정
                </button>
                <button
                  className="text-red-500"
                  onClick={async () => {
                    if (
                      await showConfirm({
                        title: "댓글을 삭제할까요?",
                        description: "삭제한 댓글은 복구할 수 없어요.",
                        variant: "destructive",
                        confirmLabel: "삭제",
                      })
                    ) {
                      change.mutate({ row, remove: true });
                    }
                  }}
                >
                  삭제
                </button>
              </div>
            </>
          )}
          {change.error && change.variables?.row.id === row.id && (
            <p role="alert" className="mt-3 text-red-500">
              {change.error instanceof BlogApiError &&
              change.error.status === 409
                ? "답글이 있는 댓글은 삭제할 수 없어요."
                : change.error.message}
            </p>
          )}
        </article>
      ))}
      {data.meta.total_pages > 1 && (
        <div className="flex justify-center gap-5">
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>
            이전
          </button>
          {page} / {data.meta.total_pages}
          <button
            disabled={page >= data.meta.total_pages}
            onClick={() => setPage(page + 1)}
          >
            다음
          </button>
        </div>
      )}
    </fieldset>
  );
}
