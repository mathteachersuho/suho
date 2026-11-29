"use client";

const KEY = "theme";

/**
 * 화면 오른쪽 아래 작은 버튼: 밝은 화면 ↔ 어두운 화면. 고른 값은 이 기기에 기억한다.
 * 지금 어떤 화면인지는 <html data-theme>(app/layout.tsx 의 THEME_SCRIPT 가 붙임)로 알고,
 * 아이콘도 CSS로 바꿔 보여 준다 (어두울 때 해, 밝을 때 달).
 */
export default function ThemeToggle() {
  function toggle() {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggle}
      title="밝은 화면 / 어두운 화면"
      aria-label="밝은 화면과 어두운 화면 바꾸기"
      className="print:hidden fixed right-3 bottom-3 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface/85 text-ink-soft shadow-card backdrop-blur transition hover:text-ink sm:right-4 sm:bottom-4"
    >
      {/* 해: 어두운 화면일 때 */}
      <svg viewBox="0 0 24 24" className="hidden h-4 w-4 [[data-theme=dark]_&]:block" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      {/* 달: 밝은 화면일 때 */}
      <svg viewBox="0 0 24 24" className="h-4 w-4 [[data-theme=dark]_&]:hidden" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      </svg>
    </button>
  );
}

/** <head>에서 화면을 그리기 전에 실행: 고른 값이 없으면 기기 설정(다크 모드)을 따른다 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${KEY}");if(t!=="dark"&&t!=="light"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}})();`;
