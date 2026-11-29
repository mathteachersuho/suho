import "server-only";
import { db } from "./db";
import { addDays, todaySeoul } from "./hwFormat";
import { withTimeout } from "./timeout";

// 선생님 첫 화면(/teacher)에 모아 보여 줄 숫자와 짧은 목록.
// 한 가지를 못 읽어도(표가 아직 없거나, 데이터베이스가 잠깐 대답을 안 해도) 첫 화면 전체가 멈추지 않게,
// 각 조회는 5초 안에 끝나지 않거나 실패하면 비어 있는 값으로 바꾼다.
// 조회는 한꺼번에 보내지 않고 하나씩 보낸다: 로그인 직후 연결을 여러 개 한꺼번에 열다 막히는 일을 줄이려고.

export const safe = <T,>(p: () => Promise<T>, fallback: T) => withTimeout(p(), 5000).catch(() => fallback);

/** 선생님이 직접 O/X를 정해야 하는 답('?')이 남은 숙제 (최근 순) */
export type ToMark = { hwId: string; title: string; n: number };
async function toMark(): Promise<ToMark[]> {
  const rows = await db()`
    select h.hw_id, h.title, count(*)::int as n, max(r.updated_at) as last
    from hw_results r join homework h on h.hw_id = r.hw_id
    where r.correct = '?'
    group by h.hw_id, h.title
    order by last desc nulls last
    limit 20`;
  return rows.map((r) => ({ hwId: r.hw_id, title: r.title, n: r.n }));
}

/** 마감이 지났는데(최근 14일) 아직 하나도 안 낸 학생 */
export type Overdue = { hwId: string; title: string; due: string; students: { id: string; name: string }[] };
async function overdue(today: string): Promise<Overdue[]> {
  const rows = await db()`
    select h.hw_id, h.title, h.due_date::text as due, s.student_id, coalesce(nullif(s.name, ''), s.student_id) as name
    from homework_students hs
    join homework h on h.hw_id = hs.hw_id
    join students s on s.student_id = hs.student_id
    where h.due_date < ${today}::date and h.due_date >= ${addDays(today, -14)}::date
      and not exists (select 1 from hw_results r where r.hw_id = hs.hw_id and r.student_id = hs.student_id)
    order by h.due_date desc, h.created_at desc, name
    limit 60`;
  const out = new Map<string, Overdue>();
  for (const r of rows) {
    if (!out.has(r.hw_id)) out.set(r.hw_id, { hwId: r.hw_id, title: r.title, due: r.due, students: [] });
    out.get(r.hw_id)!.students.push({ id: r.student_id, name: r.name });
  }
  return [...out.values()];
}

/** 위쪽 숫자 카드: 학생·반, 문제 은행, 이번 주 숙제 */
async function counts() {
  const [r] = await db()`
    select
      (select count(*)::int from students) as students,
      (select count(distinct class_id)::int from students where coalesce(class_id, '') <> '') as classes,
      (select count(*)::int from problems) as problems,
      (select count(*)::int from problems where created_at >= now() - interval '7 days') as new_problems,
      (select count(*)::int from homework where created_at >= now() - interval '7 days') as week_homework`;
  return {
    students: r.students as number,
    classes: r.classes as number,
    problems: r.problems as number,
    newProblems: r.new_problems as number,
    weekHomework: r.week_homework as number,
  };
}

export async function teacherDashboard() {
  const today = todaySeoul();
  const c = await safe(counts, { students: 0, classes: 0, problems: 0, newProblems: 0, weekHomework: 0 });
  const marks = await safe(toMark, [] as ToMark[]);
  const late = await safe(() => overdue(today), [] as Overdue[]);
  return { today, counts: c, toMark: marks, overdue: late };
}
