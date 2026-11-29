"use server";

import { revalidatePath } from "next/cache";
import { addBookDrafts, type BookDraftResult } from "@/lib/bookDrafts";
import { DIFFICULTIES } from "@/lib/difficulty";
import { reportError } from "@/lib/reportError";
import { requireTeacher } from "@/lib/session";
import { generateAction, saveAction } from "../../create/actions";
import type { SaveItem } from "../../create/types";

/*
 * 교재에서 여러 문제를 골라 한꺼번에 만들 때, 고른 문제 하나마다 부르는 일.
 * 글자 읽기(ocrAction)는 화면에서 먼저 따로 부른다 (한 번에 다 하면 서버 시간 한도 120초를 넘을 수 있어서).
 * 여기서는 문제 만들기 화면과 똑같이 원본 다시 쓰기 + 유사문제 + 분류를 하고, AI가 정한 분류로 문제 은행에 바로 저장한다.
 * 저장한 문제는 '검토함'이 꺼진 채로 들어가서, 숙제 초안에서 선생님이 확인해야 숙제로 나갈 수 있다.
 */

export type BookMakeInput = {
  bookId: string;
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  imageB64: string;
  basic: number;
  advanced: number;
  groupId: string;
};
export type BookMakeResult =
  | { ok: true; ids: string[]; originalId: string; label: string; failed: number }
  | { ok: false; error: string };

export async function bookMakeAction(input: BookMakeInput): Promise<BookMakeResult> {
  await requireTeacher();
  const text = typeof input?.text === "string" ? input.text : "";
  if (!text.trim()) return { ok: false, error: "문제 글자를 읽지 못했어요." };
  const g = await generateAction({ text, imageB64: input.imageB64, detailed: false, basic: input.basic, advanced: input.advanced });
  if ("error" in g) return { ok: false, error: g.error ?? "만들지 못했어요." };
  const { original, basic, advanced, suggestion: sug } = g.result;
  if (!sug || !(sug.grade && sug.unit && sug.type && sug.frame))
    return { ok: false, error: "AI가 분류하지 못했어요. 이 문제는 '이 문제로 만들기'로 따로 만들어 주세요." };
  const cls = { grade: sug.grade, unit: sug.unit, type: sug.type, frame: sug.frame, description: sug.description };
  const diff = sug.difficulty || "중";
  const up = DIFFICULTIES[Math.min(DIFFICULTIES.indexOf(diff as (typeof DIFFICULTIES)[number]) + 1, 2)];
  const base = { verified: false, cls };
  const items: SaveItem[] = [
    { ...base, source: "원본", ...original, difficulty: diff },
    ...basic.flatMap((c) => (c.ok ? [{ ...base, source: "AI 기본" as const, ...c.data, difficulty: diff }] : [])),
    ...advanced.flatMap((c) => (c.ok ? [{ ...base, source: "AI 실력" as const, ...c.data, difficulty: up }] : [])),
  ];
  const failed = basic.length + advanced.length - (items.length - 1);
  const r = await saveAction({
    groupId: input.groupId,
    semester: "",
    items,
    crop: { bookId: input.bookId, page: input.page, x: input.x, y: input.y, w: input.w, h: input.h, text },
  });
  if (!r.ok) return r;
  revalidatePath(`/teacher/books/${input.bookId}`);
  return { ok: true, ids: r.ids, originalId: r.ids[0], label: `${sug.type} · ${sug.frame}`, failed };
}

const s = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** 만든 문제를 학생마다 숙제 초안에 넣는다 (학생에게는 아직 안 보임) */
export async function bookDraftsAction(input: {
  assign: { studentId: string; problemIds: string[] }[];
  title: string;
  dueDate: string;
}): Promise<BookDraftResult | { error: string }> {
  await requireTeacher();
  const assign = (Array.isArray(input?.assign) ? input.assign : [])
    .map((a) => ({
      studentId: s(a?.studentId, 40),
      problemIds: [...new Set((Array.isArray(a?.problemIds) ? a.problemIds : []).map((x) => s(x, 80)).filter(Boolean))].slice(0, 200),
    }))
    .filter((a) => a.studentId && a.problemIds.length)
    .slice(0, 80);
  if (!assign.length) return { error: "학생을 정한 문제가 없어요." };
  const due = s(input.dueDate, 10);
  try {
    const r = await addBookDrafts(assign, s(input.title, 60) || "교재 유사문제", /^\d{4}-\d{2}-\d{2}$/.test(due) ? due : "", "");
    revalidatePath("/teacher/homework/drafts");
    revalidatePath("/teacher/homework");
    return r;
  } catch (e) {
    await reportError("교재 문제 숙제 초안", e);
    return { error: "숙제 초안에 넣지 못했어요. 잠시 뒤 다시 해 주세요." };
  }
}
