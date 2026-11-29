import "server-only";
import { db } from "./db";
import { DRAFT_MAX } from "./hwDraft";

/*
 * 교재에서 여러 문제를 골라 한꺼번에 만든 유사문제를 학생마다 숙제 초안에 넣는다.
 * 초안은 학생에게 보이지 않고, 선생님이 숙제 초안 화면에서 확인하고 승인해야 숙제로 나간다.
 * 그 학생의 검토 중인 초안이 있으면 지우지 않고 뒤에 붙인다 (이미 고쳐 둔 초안을 잃지 않게).
 * 검수하지 않은 문제는 AI가 만든 문제로 표시해서, 선생님이 '확인함'을 누르거나 빼야 승인할 수 있다 (숙제 초안과 같은 원칙).
 */

export type BookAssign = { studentId: string; problemIds: string[] };
export type BookDraftResult = { added: { studentId: string; problems: number; appended: boolean }[]; skipped: { studentId: string; reason: string }[] };

const newId = (p: string) => `${p}${Date.now()}${Math.random().toString(36).slice(2, 6)}`;

export async function addBookDrafts(assign: BookAssign[], title: string, dueDate: string, memo: string): Promise<BookDraftResult> {
  const batchId = newId("b");
  const out: BookDraftResult = { added: [], skipped: [] };
  for (const a of assign) {
    type One = { reason: string } | { problems: number; appended: boolean; cut: number };
    const r: One = await db().begin(async (tx): Promise<One> => {
      const [s] = await tx`select 1 from students where student_id = ${a.studentId}`;
      if (!s) return { reason: "학생을 찾지 못했어요" };
      const found = await tx`select id, verified from problems where id = any(${a.problemIds})`;
      const verified = new Map(found.map((p) => [p.id as string, !!p.verified]));
      const ids = a.problemIds.filter((id) => verified.has(id));
      if (!ids.length) return { reason: "넣을 문제가 없어요" };
      const [open] = await tx`
        select draft_id from hw_drafts where student_id = ${a.studentId} and status = 'draft'
        order by created_at desc limit 1 for update`;
      const draftId: string = (open?.draft_id as string | undefined) ?? newId("d");
      if (!open) {
        await tx`
          insert into hw_drafts (draft_id, batch_id, student_id, title, due_date, memo, short, verified_only)
          values (${draftId}, ${batchId}, ${a.studentId}, ${title}, ${dueDate || null}, ${memo}, '[]'::jsonb, false)`;
      }
      const have = new Set((await tx`select problem_id from hw_draft_problems where draft_id = ${draftId}`).map((r) => r.problem_id as string));
      const [{ pos }] = await tx`select coalesce(max(position), 0)::int as pos from hw_draft_problems where draft_id = ${draftId}`;
      const room = Math.max(0, DRAFT_MAX - have.size);
      const fresh = ids.filter((id) => !have.has(id)).slice(0, room);
      if (fresh.length)
        await tx`insert into hw_draft_problems ${tx(
          fresh.map((problem_id, i) => ({ draft_id: draftId, problem_id, position: (pos as number) + i + 1, made_by_ai: !verified.get(problem_id) })),
        )}`;
      return { problems: fresh.length, appended: !!open, cut: ids.filter((id) => !have.has(id)).length - fresh.length };
    });
    if ("reason" in r) out.skipped.push({ studentId: a.studentId, reason: r.reason });
    else {
      out.added.push({ studentId: a.studentId, problems: r.problems, appended: r.appended });
      if (r.cut > 0) out.skipped.push({ studentId: a.studentId, reason: `초안은 ${DRAFT_MAX}문제까지라 ${r.cut}문제는 못 넣었어요` });
    }
  }
  return out;
}
