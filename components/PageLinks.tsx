"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSessionStore } from "@components/store/sessionStore";

const pages = [
  { href: "/articles", label: "Articles" },
  { href: "/mypage?tab=history", label: "History" },
  { href: "/profile", label: "About" },
];

export default function PageLinks({ onClose }: { onClose?: () => void }) {
  const pathname = usePathname();
  const uid = useSessionStore((state) => state.session?.user.id);

  return pages.map(({ href, label }) => {
    if (uid && label === "History") return null;
    return (
      <Link
        key={href}
        href={href}
        onClick={onClose}
        aria-current={pathname === href ? "page" : undefined}
        className="flex items-center gap-1.5 py-3 text-base font-semibold text-gray-900 transition-colors hover:text-blue-500 dark:text-gray-100 dark:hover:text-blue-400 lg:rounded-lg lg:px-3 lg:py-2 lg:text-[15px] lg:leading-[1.5] lg:text-[rgba(3,18,40,0.7)] lg:hover:bg-white/40 lg:hover:text-gray-950 lg:hover:backdrop-blur-md dark:lg:text-gray-200 dark:lg:hover:bg-white/10 dark:lg:hover:text-white"
      >
        {label}
      </Link>
    );
  });
}
