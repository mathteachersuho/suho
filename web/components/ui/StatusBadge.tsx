import type { ReactNode } from "react";
import { IconAlertCircle, IconCheckCircle, IconClock, IconXCircle } from "@/components/Icons";

/**
 * 상태 라벨 (21st.dev "Status Badge" @serafimcloud, MIT 모양을 우리 색으로 다시 만듦).
 * 흰 알약 안에 [색 아이콘 + 상태] | [회색 덧붙임 글] 두 칸. 덧붙임(right)은 없어도 된다.
 * 색은 아이콘에만 넣어 화면이 알록달록해지지 않게 한다.
 */
export type BadgeStatus = "good" | "bad" | "warn" | "accent" | "gray";

const TONE: Record<BadgeStatus, string> = {
  good: "text-good",
  bad: "text-bad",
  warn: "text-warn",
  accent: "text-accent",
  gray: "text-ink-faint",
};
const ICON: Record<BadgeStatus, (p: { className?: string }) => ReactNode> = {
  good: IconCheckCircle,
  bad: IconXCircle,
  warn: IconAlertCircle,
  accent: IconClock,
  gray: IconClock,
};

export default function StatusBadge({
  status,
  label,
  right,
  icon,
  className = "",
}: {
  status: BadgeStatus;
  label: ReactNode;
  right?: ReactNode;
  /** 기본 아이콘 대신 쓸 아이콘 */
  icon?: (p: { className?: string }) => ReactNode;
  className?: string;
}) {
  const Icon = icon ?? ICON[status];
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border border-line bg-surface text-xs leading-5 whitespace-nowrap tabular-nums shadow-[0_1px_2px_rgb(20_28_60/0.04)] ${className}`}
    >
      <span className="inline-flex items-center gap-1 py-0.5 pr-2 pl-1.5 font-semibold text-ink">
        <span className={TONE[status]}>
          <Icon className="h-3.5 w-3.5" />
        </span>
        {label}
      </span>
      {right !== undefined && right !== null && right !== "" && (
        <>
          <span aria-hidden="true" className="h-3.5 w-px bg-line" />
          <span className="inline-flex items-center gap-1 py-0.5 pr-2.5 pl-2 text-ink-soft">{right}</span>
        </>
      )}
    </span>
  );
}
