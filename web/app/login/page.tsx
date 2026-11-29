import { redirect } from "next/navigation";
import { Logo } from "@/components/Brand";
import { getSession } from "@/lib/session";
import LoginForm from "./LoginForm";

const POINTS = [
  ["오답 → 유형", "틀린 문제의 유형을 찾아 비슷한 문제로 다시 연습해요."],
  ["숙제 → 바로 채점", "답을 적으면 그 자리에서 결과를 확인해요."],
  ["기록 → 성장", "내가 약한 유형과 나아진 점이 한눈에 보여요."],
];

export default async function LoginPage() {
  const s = await getSession();
  if (s) redirect(s.role === "teacher" ? "/teacher" : "/student");
  return (
    <main className="grid flex-1 lg:grid-cols-[1.1fr_1fr]">
      {/* 왼쪽 소개 (넓은 화면에서만): 밝은 바탕에 옅은 파랑·보라 번짐 */}
      <section className="relative hidden overflow-hidden border-r border-line/70 p-12 lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(520px 420px at 12% 8%, var(--glow-1), transparent 65%), radial-gradient(520px 460px at 88% 92%, var(--glow-2), transparent 65%), radial-gradient(420px 360px at 70% 30%, var(--glow-3), transparent 65%)",
          }}
        />
        <div className="relative">
          <Logo size={32} />
        </div>
        <div className="relative max-w-md">
          <p className="eyebrow">수학 숙제 · 오답 관리</p>
          <h2 className="mt-3 text-[2.6rem] leading-[1.15] font-semibold tracking-[-0.03em] text-ink">
            틀린 문제가
            <br />
            <span className="text-accent">실력이 되는 곳</span>
          </h2>
          <ul className="mt-10 space-y-3">
            {POINTS.map(([t, d]) => (
              <li key={t} className="rounded-2xl border border-line bg-surface/70 px-5 py-4 shadow-card backdrop-blur">
                <p className="font-semibold text-ink">{t}</p>
                <p className="mt-0.5 text-sm text-ink-soft">{d}</p>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-ink-faint">© 수원메가스터디</p>
      </section>

      {/* 오른쪽 로그인 */}
      <section className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h1 className="page-title">로그인</h1>
          <p className="mt-1 mb-6 text-sm text-ink-soft">선생님께 받은 아이디로 들어오세요.</p>
          <LoginForm />
          <p className="mt-6 text-xs text-ink-faint">아이디나 비밀번호를 잊었다면 선생님께 새 비밀번호를 받으세요.</p>
        </div>
      </section>
    </main>
  );
}
