"use client";

import { AnimatePresence, motion } from "framer-motion";
import { XIcon } from "lucide-react";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { SocialLoginButton } from "./SocialLoginButton";
import { useLogin } from "@components/lib/hooks/useLogin";
import { useLoginModalStore } from "@components/store/loginModalStore";

export default function LoginModal() {
  const isOpen = useLoginModalStore((s) => s.isOpen);
  const close = useLoginModalStore((s) => s.close);
  const { isLoading, handleSocialLogin } = useLogin();

  // ESC + body scroll lock
  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = "hidden";
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.body.style.overflow = "auto";
      window.removeEventListener("keydown", handleEsc);
    };
  }, [isOpen, close]);


  if (typeof window === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className="absolute inset-0 bg-black/45 backdrop-blur-sm"
            onClick={close}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-title"
            className="relative max-h-[calc(100dvh-2rem)] w-full max-w-[420px] overflow-y-auto rounded-[12px] border border-gray-100 bg-white shadow-[0_16px_60px_rgba(15,23,42,0.18)] scrollbar-hide dark:border-white/10 dark:bg-zinc-950"
          >
            <header className="flex items-center justify-between border-b border-gray-100 px-5 py-3 dark:border-white/10 sm:px-6">
              <h2 id="login-title" className="text-lg font-bold text-gray-950 dark:text-white">
                로그인
              </h2>
              <button
                type="button"
                onClick={close}
                aria-label="로그인 창 닫기"
                className="-mr-2 grid size-10 place-items-center rounded-[12px] text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/10"
              >
                <XIcon size={20} />
              </button>
            </header>
            <div className="px-5 py-6 sm:p-7">
              <p className="text-center text-xl font-bold tracking-tight text-gray-950 dark:text-white">
                TaeHyun&apos;s Devlog
              </p>
              <p className="mt-2 text-balance text-center text-sm leading-6 text-gray-500 dark:text-gray-400">
                관심 있는 아티클을 저장하고 댓글로 이야기를 나눠보세요.
              </p>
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
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
