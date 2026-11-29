import type { Metadata } from "next";
import Link from "next/link";
import { IconChart, IconDown, IconStar, IconUsers } from "@/components/Icons";
import { unseenErrors } from "@/lib/errorLog";
import { listStudents } from "@/lib/students";
import { deleteStudent, updateStudent } from "../actions";
import { AddStudentForm, DeleteStudentButton, ResetPasswordButton } from "../StudentForms";
import EmptyState from "@/components/ui/EmptyState";
import IconAlert from "@/components/ui/IconAlert";

export const metadata: Metadata = { title: "학생 관리 · 수원메가스터디" };

export default async function StudentsPage() {
  const [students, newErrors] = await Promise.all([listStudents(), unseenErrors()]);
  const groups = new Map<string, typeof students>();
  for (const s of students) {
    const key = s.classId || "";
    groups.set(key, [...(groups.get(key) || []), s]);
  }
  const classes = [...groups.keys()].filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Students</p>
          <h1 className="mt-1 page-title">학생 관리</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/teacher/errors" className="btn-soft px-3 py-2">
            오류 기록
            {newErrors > 0 && <span className="rounded-full bg-bad px-1.5 text-xs font-semibold tabular-nums text-white">{newErrors}</span>}
          </Link>
          <dl className="flex gap-2">
          <div className="rounded-xl border border-line bg-surface px-4 py-2">
            <dt className="text-xs text-ink-faint">학생</dt>
            <dd className="text-lg font-semibold tabular-nums">{students.length}</dd>
          </div>
          <div className="rounded-xl border border-line bg-surface px-4 py-2">
            <dt className="text-xs text-ink-faint">반</dt>
            <dd className="text-lg font-semibold tabular-nums">{classes.length}</dd>
          </div>
          </dl>
        </div>
      </div>

      {newErrors > 0 && (
        <IconAlert
          tone="bad"
          title={`확인하지 않은 오류가 ${newErrors}건 있어요`}
          action={
            <Link href="/teacher/errors" className="btn-danger px-3.5 py-1.5">
              오류 보기
            </Link>
          }
        >
          학생이 어떤 화면에서 막혔는지 확인해 보세요.
        </IconAlert>
      )}

      <AddStudentForm classes={classes} />

      {students.length === 0 ? (
        <EmptyState icon={<IconUsers />} title="아직 학생이 없어요">
          위에서 첫 학생을 추가해 보세요.
        </EmptyState>
      ) : (
        [...groups.entries()].map(([classId, list]) => (
          // 반 이름을 누르면 그 반 학생들이 펼쳐진다 (처음에는 접혀 있음)
          <details key={classId || "none"} className="overflow-hidden rounded-2xl border border-line bg-surface">
            <summary className="flex cursor-pointer list-none items-center gap-2 bg-surface-2/60 px-5 py-3 text-sm font-semibold hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
              {classId || "반 미정"}
              <span className="font-normal text-ink-faint">{list.length}명</span>
              <IconDown className="ml-auto h-4 w-4 text-ink-faint chev transition-transform" />
            </summary>
            <ul className="divide-y divide-line border-t border-line">
              {list.map((s) => (
                <li key={s.studentId} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-start">
                  <div className="flex min-w-44 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent">
                      {(s.name || s.studentId).slice(0, 1)}
                    </span>
                    <Link href={`/teacher/students/${encodeURIComponent(s.studentId)}`} className="group">
                      <p className="font-medium leading-tight group-hover:text-accent group-hover:underline">{s.name || "(이름 없음)"}</p>
                      <p className="text-sm text-ink-faint">@{s.studentId}</p>
                    </Link>
                  </div>
                  <form action={updateStudent} className="flex flex-1 flex-wrap gap-2">
                    <input type="hidden" name="studentId" value={s.studentId} />
                    <input name="name" defaultValue={s.name} className="field w-36 py-2" placeholder="이름" aria-label="이름" />
                    <input
                      name="classId"
                      defaultValue={s.classId}
                      className="field w-32 py-2"
                      placeholder="반"
                      aria-label="반"
                      list="class-list"
                    />
                    <button className="btn-soft px-3 py-2">저장</button>
                  </form>
                  <div className="flex flex-wrap items-start gap-2">
                    <Link href={`/teacher/students/${encodeURIComponent(s.studentId)}`} className="btn-soft px-3 py-2">
                      <IconChart />
                      오답·유형
                    </Link>
                    <Link href={`/teacher/students/${encodeURIComponent(s.studentId)}#marked-list`} className="btn-soft px-3 py-2">
                      <IconStar />
                      중요 문제
                    </Link>
                    <ResetPasswordButton studentId={s.studentId} />
                    <DeleteStudentButton studentId={s.studentId} action={deleteStudent} />
                  </div>
                </li>
              ))}
            </ul>
          </details>
        ))
      )}
    </div>
  );
}
