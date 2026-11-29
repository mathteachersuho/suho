import type { Metadata, Viewport } from "next";
import "katex/dist/katex.min.css";
import "./globals.css";
import ThemeToggle, { THEME_SCRIPT } from "@/components/ThemeToggle";

export const metadata: Metadata = {
  title: "수원메가스터디",
  description: "수원메가스터디 수학: 문제, 숙제, 오답노트를 한 곳에서",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f8fc" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0f17" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full" suppressHydrationWarning>
      <head>
        {/* 밝은/어두운 화면: 그리기 전에 정해서 깜빡이지 않게 */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {/* Pretendard 글꼴: 화면에 쓰인 글자만 내려받는 방식이라 가볍다 */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        {children}
        <ThemeToggle />
      </body>
    </html>
  );
}
