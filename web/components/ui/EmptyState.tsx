import type { ReactNode } from "react";

/**
 * 빈 화면 안내 (21st.dev "Empty" bordered @cnippet-dev, MIT 모양을 우리 색으로 다시 만듦).
 * 점선 테두리 상자 가운데에 [겹친 카드 모양 아이콘] → 제목 → 설명 → 버튼.
 * compact: 카드 안 작은 목록처럼 좁은 곳에 쓰는 낮은 버전.
 */
export default function EmptyState({
  icon,
  title,
  children,
  action,
  compact = false,
  className = "",
}: {
  icon?: ReactNode;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col items-center rounded-2xl border border-dashed border-line bg-surface/70 text-center ${compact ? "px-5 py-7" : "px-6 py-12"} ${className}`}
    >
      {icon && (
        // 뒤에 살짝 기울어진 카드 두 장을 깔아 겹친 느낌을 준다
        <span className={`relative ${compact ? "mb-3" : "mb-4"} flex h-11 w-11 items-center justify-center`}>
          <span aria-hidden="true" className="absolute inset-0 -translate-x-1.5 -rotate-12 rounded-xl border border-line bg-surface-2" />
          <span aria-hidden="true" className="absolute inset-0 translate-x-1.5 rotate-12 rounded-xl border border-line bg-surface-2" />
          <span className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink-soft shadow-card [&_svg]:h-5 [&_svg]:w-5">
            {icon}
          </span>
        </span>
      )}
      <p className={`font-semibold text-ink ${compact ? "text-[15px]" : "text-base"}`}>{title}</p>
      {children && <div className="mt-1 max-w-sm text-sm leading-relaxed text-ink-soft">{children}</div>}
      {action && <div className={compact ? "mt-4" : "mt-5"}>{action}</div>}
    </div>
  );
}
