import type { ReactNode } from "react";
import { IconAlertCircle, IconCheckCircle, IconInfo, IconXCircle } from "@/components/Icons";

/**
 * 안내 상자 (21st.dev "Icon Alert" @sean0205, MIT 모양을 우리 색으로 다시 만듦).
 * 얇은 테두리 상자 안에 [아이콘 + 굵은 제목], 그 아래 한 칸 들여 쓴 설명.
 * tone: info(포인트 색) · good(잘 됨) · warn(주의) · bad(잘못됨)
 */
export type AlertTone = "info" | "good" | "warn" | "bad";

const BOX: Record<AlertTone, string> = {
  info: "border-accent/25 bg-accent-soft/60",
  good: "border-good/25 bg-good-soft/70",
  warn: "border-warn/30 bg-warn-soft/80",
  bad: "border-bad/25 bg-bad-soft/80",
};
const TONE: Record<AlertTone, string> = { info: "text-accent", good: "text-good", warn: "text-warn", bad: "text-bad" };
const ICON: Record<AlertTone, (p: { className?: string }) => ReactNode> = {
  info: IconInfo,
  good: IconCheckCircle,
  warn: IconAlertCircle,
  bad: IconXCircle,
};

export default function IconAlert({
  tone = "info",
  title,
  children,
  action,
  className = "",
}: {
  tone?: AlertTone;
  /** 굵은 한 줄. 없으면 설명만 아이콘 옆에 쓴다 */
  title?: ReactNode;
  children?: ReactNode;
  /** 오른쪽(휴대폰은 아래)에 붙는 버튼·링크 */
  action?: ReactNode;
  className?: string;
}) {
  const Icon = ICON[tone];
  return (
    <div
      role={tone === "bad" ? "alert" : "status"}
      className={`flex flex-wrap items-start gap-x-3 gap-y-2 rounded-xl border px-4 py-3 text-sm ${BOX[tone]} ${className}`}
    >
      <span className={`mt-0.5 shrink-0 ${TONE[tone]}`}>
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0 flex-1 leading-relaxed">
        {title && <p className={`font-semibold ${tone === "bad" ? "text-bad" : "text-ink"}`}>{title}</p>}
        {children && <div className={title ? "mt-0.5 text-ink-soft" : tone === "bad" ? "font-medium text-bad" : "text-ink"}>{children}</div>}
      </div>
      {action && <div className="ml-auto shrink-0 self-center">{action}</div>}
    </div>
  );
}
