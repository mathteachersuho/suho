import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  IconAlertCircle,
  IconArrow,
  IconBook,
  IconCheck,
  IconClipboard,
  IconClock,
  IconDownload,
  IconPlus,
  IconRefresh,
  IconSparkle,
  IconUsers,
} from "@/components/Icons";
import EmptyState from "@/components/ui/EmptyState";
import StatusBadge from "@/components/ui/StatusBadge";
import { backupDue } from "@/lib/backup";
import { pendingCount } from "@/lib/bankReview";
import { safe, teacherDashboard } from "@/lib/dashboard";
import { unseenErrors } from "@/lib/errorLog";
import { listHomeworkByClass, type ClassHomework } from "@/lib/homework";
import { pendingDraftCount } from "@/lib/hwDraft";
import { dayLabel, dueLabel } from "@/lib/hwFormat";
import { dueStudents } from "@/lib/review";

export const metadata: Metadata = { title: "처음 화면 · 수원메가스터디" };

/**
 * 선생님 첫 화면: 로그인하면 바로 보이는 업무 모음.
 * 위: 오늘 날짜와 할 일 수, 자주 쓰는 버튼 / 숫자 카드 / 지금 확인할 일(있는 것만) / 최근 숙제와 안 낸 학생.
 */
export default async function TeacherHome() {
  // 하나씩 차례로 읽는다 (lib/dashboard.ts 설명). 늦거나 실패한 칸은 비워 두고 화면은 그대로 보여 준다.
  const dash = await teacherDashboard();
  const drafts = await safe(pendingDraftCount, 0);
  const reviewDue = await safe(dueStudents, new Map<string, number>());
  const checks = await safe(pendingCount, 0);
  const errors = await safe(unseenErrors, 0);
  const backup = await safe(backupDue, false);
  const recent = await safe(() => listHomeworkByClass(6), [] as ClassHomework[]);
  const { counts, toMark, overdue } = dash;
  const markTotal = toMark.reduce((s, h) => s + h.n, 0);
  const lateTotal = overdue.reduce((s, h) => s + h.students.length, 0);

  const tasks: Task[] = [
    markTotal > 0 && {
      key: "mark",
      tone: "warn",
      icon: <IconCheck />,
      title: "채점 확인",
      count: `${markTotal}개`,
      desc: "자동 채점이 판단하지 못한 답이에요. O/X를 정해 주세요.",
      href: toMark.length === 1 ? `/teacher/homework/${toMark[0].hwId}` : "/teacher/homework",
    },
    drafts > 0 && {
      key: "drafts",
      tone: "accent",
      icon: <IconSparkle />,
      title: "숙제 초안 검토",
      count: `${drafts}명`,
      desc: "승인해야 학생에게 숙제가 나가요.",
      href: "/teacher/homework/drafts",
    },
    reviewDue.size > 0 && {
      key: "review",
      tone: "accent",
      icon: <IconRefresh />,
      title: "오늘 복습할 학생",
      count: `${reviewDue.size}명`,
      desc: "전에 틀린 유형을 다시 풀 날이 됐어요.",
      href: "/teacher/homework/new?mode=weak&due=1",
    },
    checks > 0 && {
      key: "checks",
      tone: "warn",
      icon: <IconBook />,
      title: "문제 점검 확인",
      count: `${checks}개`,
      desc: "자동 점검이 고칠 안을 찾은 문제예요.",
      href: "/teacher/bank/review",
    },
    errors > 0 && {
      key: "errors",
      tone: "bad",
      icon: <IconAlertCircle />,
      title: "새 오류",
      count: `${errors}건`,
      desc: "학생이 어떤 화면에서 막혔는지 확인해 보세요.",
      href: "/teacher/errors",
    },
    backup && {
      key: "backup",
      tone: "gray",
      icon: <IconDownload />,
      title: "백업 받기",
      count: "",
      desc: "일주일 넘게 백업을 받지 않았어요.",
      href: "/teacher/backup",
    },
  ].filter(Boolean) as Task[];

  return (
    <div className="space-y-8">
      {/* 인사와 자주 쓰는 버튼 */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{dayLabel(dash.today)} · 오늘</p>
          <h1 className="mt-1 page-title break-keep">{tasks.length ? `선생님, 확인할 일이 ${tasks.length}가지 있어요` : "선생님, 오늘은 확인할 일이 없어요"}</h1>
          <p className="mt-1 text-sm break-keep text-ink-soft">채점·초안·복습처럼 손이 가야 하는 일만 모았어요. 누르면 바로 그 화면으로 가요.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/teacher/create" className="btn-soft">
            <IconSparkle />
            문제 만들기
          </Link>
          <Link href="/teacher/books" className="btn-soft">
            <IconBook />
            교재에서 만들기
          </Link>
          <Link href="/teacher/homework/new" className="btn-main">
            <IconPlus />
            숙제 내기
          </Link>
        </div>
      </div>

      {/* 숫자 카드 */}
      <section aria-label="한눈에 보기" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="학생" value={counts.students} unit="명" note={counts.classes ? `반 ${counts.classes}개` : "반 없음"} href="/teacher/students" icon={<IconUsers />} />
        <Stat label="문제 은행" value={counts.problems} unit="문제" note={counts.newProblems ? `이번 주 +${counts.newProblems}` : "이번 주 새 문제 없음"} href="/teacher/bank" icon={<IconBook />} />
        <Stat label="이번 주 낸 숙제" value={counts.weekHomework} unit="개" note="최근 7일" href="/teacher/homework" icon={<IconClipboard />} />
        <Stat
          label="마감 지나고 안 낸 학생"
          value={lateTotal}
          unit="명"
          note="최근 2주 숙제"
          href="#overdue"
          icon={<IconClock />}
          alert={lateTotal > 0}
        />
      </section>

      {/* 지금 확인할 일 */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">지금 확인할 일</h2>
        {tasks.length ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {tasks.map((t) => (
              <TaskCard key={t.key} t={t} />
            ))}
          </div>
        ) : (
          <EmptyState compact icon={<IconCheck />} title="확인할 일이 없어요">
            채점, 숙제 초안, 복습, 문제 점검이 모두 끝났어요.
          </EmptyState>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* 최근 숙제 */}
        <section className="space-y-3 lg:col-span-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">최근 숙제</h2>
            <Link href="/teacher/homework" className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
              전체 보기 <IconArrow className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recent.length ? (
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
              {recent.slice(0, 6).map((h) => (
                <RecentRow key={`${h.hwId}-${h.classId}`} h={h} />
              ))}
            </ul>
          ) : (
            <EmptyState
              compact
              icon={<IconClipboard />}
              title="아직 낸 숙제가 없어요"
              action={
                <Link href="/teacher/homework/new" className="btn-soft">
                  <IconPlus className="h-4 w-4" />
                  숙제 내기
                </Link>
              }
            />
          )}
        </section>

        {/* 안 낸 학생 · 채점 확인할 숙제 */}
        <section id="overdue" className="scroll-mt-24 space-y-3 lg:col-span-2">
          <h2 className="text-lg font-semibold">마감 지나고 안 낸 학생</h2>
          {overdue.length ? (
            <ul className="space-y-2">
              {overdue.slice(0, 5).map((h) => (
                <li key={h.hwId} className="rounded-2xl border border-line bg-surface p-4 shadow-card">
                  <Link href={`/teacher/homework/${h.hwId}`} className="flex items-center gap-2 hover:text-accent">
                    <span className="min-w-0 flex-1 truncate font-medium">{h.title}</span>
                    <StatusBadge status="bad" label="마감 지남" right={dueLabel(h.due)} />
                  </Link>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {h.students.map((s) => (
                      <Link
                        key={s.id}
                        href={`/teacher/students/${encodeURIComponent(s.id)}`}
                        className="rounded-full bg-surface-2 px-2.5 py-0.5 text-sm text-ink-soft hover:bg-accent-soft hover:text-accent"
                      >
                        {s.name}
                      </Link>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState compact icon={<IconUsers />} title="모두 냈어요">
              최근 2주 동안 마감이 지난 숙제를 안 낸 학생이 없어요.
            </EmptyState>
          )}

          {toMark.length > 1 && (
            <div className="space-y-2 pt-3">
              <h2 className="text-lg font-semibold">채점 확인할 숙제</h2>
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
                {toMark.slice(0, 5).map((h) => (
                  <li key={h.hwId}>
                    <Link href={`/teacher/homework/${h.hwId}`} className="flex items-center gap-2 px-4 py-3 hover:bg-surface-2">
                      <span className="min-w-0 flex-1 truncate">{h.title}</span>
                      <StatusBadge status="warn" label="확인" right={`${h.n}개`} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

type Tone = "accent" | "warn" | "bad" | "gray";
type Task = { key: string; tone: Tone; icon: ReactNode; title: string; count: string; desc: string; href: string };

const TONE: Record<Tone, string> = {
  accent: "bg-accent-soft text-accent",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  gray: "bg-surface-2 text-ink-soft",
};

function TaskCard({ t }: { t: Task }) {
  return (
    <Link
      href={t.href}
      className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card transition hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-pop"
    >
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl [&_svg]:h-5 [&_svg]:w-5 ${TONE[t.tone]}`}>{t.icon}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="font-semibold">{t.title}</span>
          {t.count && <span className="text-lg font-bold tabular-nums text-ink">{t.count}</span>}
        </span>
        <span className="block text-sm break-keep text-ink-soft">{t.desc}</span>
      </span>
      <IconArrow className="h-4 w-4 shrink-0 text-ink-faint transition group-hover:translate-x-0.5 group-hover:text-accent" />
    </Link>
  );
}

function Stat({ label, value, unit, note, href, icon, alert = false }: { label: string; value: number; unit: string; note: string; href: string; icon: ReactNode; alert?: boolean }) {
  return (
    <Link href={href} className="rounded-2xl border border-line bg-surface p-4 shadow-card transition hover:border-accent/40">
      <span className="flex items-center gap-1.5 text-sm text-ink-soft [&_svg]:h-4 [&_svg]:w-4">
        {icon}
        {label}
      </span>
      <span className="mt-2 flex items-baseline gap-1">
        <span className={`text-[1.75rem] leading-none font-bold tabular-nums ${alert ? "text-bad" : "text-ink"}`}>{value}</span>
        <span className="text-sm text-ink-soft">{unit}</span>
      </span>
      <span className="mt-1.5 block text-xs text-ink-faint">{note}</span>
    </Link>
  );
}

function RecentRow({ h }: { h: ClassHomework }) {
  const graded = h.submittedCount * h.problemCount;
  const rate = graded ? Math.round((h.correctCount / graded) * 100) : null;
  const allIn = h.studentCount > 0 && h.submittedCount === h.studentCount;
  return (
    <li>
      <Link href={`/teacher/homework/${h.hwId}`} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-3 hover:bg-surface-2">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{h.title}</span>
          <span className="block text-xs text-ink-faint">{[h.classId || "반 없음", dayLabel(h.day), dueLabel(h.dueDate)].filter(Boolean).join(" · ")}</span>
        </span>
        <StatusBadge
          status={allIn ? "good" : h.submittedCount ? "accent" : "gray"}
          label={allIn ? "모두 냄" : h.submittedCount ? "내는 중" : "아직 안 냄"}
          right={
            <>
              {h.submittedCount}/{h.studentCount}명{rate !== null && <span className="text-ink-faint">· 정답 {rate}%</span>}
            </>
          }
        />
      </Link>
    </li>
  );
}
