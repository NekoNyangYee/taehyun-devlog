"use client";

import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import { SocialLoginButton } from "./SocialLoginButton";
import { useLogin } from "@components/lib/hooks/useLogin";
import { useLoginModalStore } from "@components/store/loginModalStore";

export default function LoginModal() {
  const isOpen = useLoginModalStore((s) => s.isOpen);
  const close = useLoginModalStore((s) => s.close);
  const { isLoading, handleSocialLogin } = useLogin();

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className="max-w-sm p-6">
        <DialogTitle className="pr-9 text-xl font-bold tracking-tight">
          로그인
        </DialogTitle>
        <DialogDescription className="mt-3 break-keep text-balance text-[15px] leading-6 text-neutral-800 dark:text-zinc-300">
          관심 있는 글을 저장하고 댓글을 남겨보세요.
        </DialogDescription>
        <div className="mt-6 grid gap-3">
          {(["google", "kakao"] as const).map((provider) => (
            <SocialLoginButton
              key={provider}
              provider={provider}
              onClick={() => handleSocialLogin(provider)}
              disabled={isLoading}
            />
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
