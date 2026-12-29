import { Clock3 } from "lucide-react";

export function ReadingTime({ minutes }: { minutes?: number }) {
  if (!minutes || minutes < 1) return null;
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap" title="예상 읽기 시간">
      <Clock3 size={14} aria-hidden="true" />
      <span className="sr-only">예상 읽기 시간 </span>약 {minutes}분
    </span>
  );
}
