"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { IconSparkle, IconX } from "@/components/Icons";
import StudentPicker, { type PickStudent } from "@/components/StudentPicker";
import { cropPage, type Rect } from "@/lib/pdfClient";
import { ocrAction } from "../../create/actions";
import { bookDraftsAction, bookMakeAction } from "./batchActions";

/*
 * 교재에서 여러 문제를 골라 목록에 모으고, 문제마다 학생을 정한 뒤 한 번에 만든다.
 * 1) 문제마다 글자 읽기 → 원본 다시 쓰기 + 유사문제 → 문제 은행에 저장 (하나씩 차례로)
 * 2) 학생을 정한 문제는 그 학생의 숙제 초안에 넣는다. 선생님이 숙제 초안 화면에서 승인해야 숙제로 나간다.
 * 목록은 이 컴퓨터(브라우저)에 기억해서 새로고침해도 남는다.
 */

export type BasketStatus = "wait" | "read" | "make" | "done" | "fail";
export type BasketItem = {
  key: string;
  page: number;
  rect: Rect;
  /** 전에 읽어 둔 글자 (있으면 글자 읽기를 건너뜀) */
  text?: string;
  students: string[];
  status: BasketStatus;
  error?: string;
  groupId: string;
  /** 저장한 문제 번호 (첫 번째가 원본) */
  ids?: string[];
  label?: string;
  failed?: number;
  /** 이미 숙제 초안에 넣은 학생 */
  sent?: string[];
};

const MAX_ITEMS = 30;
const storeKey = (bookId: string) => `book-basket-v1:${bookId}`;

function newGroupId() {
  return `${Date.now()}x${String(Math.floor(Math.random() * 1e6)).padStart(6, "0")}`;
}

/** 두 네모가 얼마나 겹치는지 (작은 쪽 넓이 기준 0~1) */
export function overlap(a: Rect, b: Rect) {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  if (w <= 0 || h <= 0) return 0;
  return (w * h) / Math.min(a.w * a.h, b.w * b.h);
}

/** 목록 상태 + 브라우저에 기억 */
export function useBasket(bookId: string) {
  const [items, setItems] = useState<BasketItem[]>([]);
  const loaded = useRef(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storeKey(bookId));
      if (raw) {
        const list = JSON.parse(raw) as BasketItem[];
        // 하던 중에 창을 닫았으면 다시 할 수 있게
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setItems(list.map((it) => (it.status === "read" || it.status === "make" ? { ...it, status: "wait" } : it)));
      }
    } catch {}
    loaded.current = true;
  }, [bookId]);
  useEffect(() => {
    if (!loaded.current) return;
    try {
      if (items.length) localStorage.setItem(storeKey(bookId), JSON.stringify(items));
      else localStorage.removeItem(storeKey(bookId));
    } catch {}
  }, [bookId, items]);

  /** 목록에 담기. 이미 담은 자리면 false */
  const add = (page: number, rect: Rect, text?: string): "ok" | "dup" | "full" => {
    if (items.some((it) => it.page === page && overlap(it.rect, rect) > 0.6)) return "dup";
    if (items.length >= MAX_ITEMS) return "full";
    const last = items[items.length - 1];
    setItems((list) => [...list, { key: newGroupId(), page, rect, text, students: last ? [...last.students] : [], status: "wait", groupId: newGroupId() }]);
    return "ok";
  };
  return { items, setItems, add };
}

function Spinner() {
  return <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />;
}

const COUNT_OPTIONS = Array.from({ length: 11 }, (_, n) => n);

export default function BookBasket({
  bookId,
  bookTitle,
  offset,
  doc,
  students,
  defaultDue,
  basket,
  onGo,
  onMade,
}: {
  bookId: string;
  bookTitle: string;
  offset: number;
  doc: PDFDocumentProxy | null;
  students: PickStudent[];
  defaultDue: string;
  basket: ReturnType<typeof useBasket>;
  onGo: (pdfPage: number) => void;
  onMade: () => void;
}) {
  const { items, setItems } = basket;
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [basic, setBasic] = useState(4);
  const [advanced, setAdvanced] = useState(2);
  const [withOriginal, setWithOriginal] = useState(false);
  const [title, setTitle] = useState(`${bookTitle} 유사문제`.slice(0, 40));
  const [due, setDue] = useState(defaultDue);
  const [running, setRunning] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string; lines?: string[] } | null>(null);
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // 작은 그림 (목록에서 어떤 문제인지 보이게)
  useEffect(() => {
    if (!doc) return;
    const need = items.filter((it) => !thumbs[it.key]);
    if (!need.length) return;
    let alive = true;
    (async () => {
      for (const it of need) {
        try {
          const img = await cropPage(await doc.getPage(it.page), it.rect, 420);
          if (!alive) return;
          setThumbs((t) => ({ ...t, [it.key]: img.url }));
        } catch {}
      }
    })();
    return () => {
      alive = false;
    };
  }, [doc, items, thumbs]);

  const nameOf = (id: string) => students.find((s) => s.studentId === id)?.name || id;
  // itemsRef 도 바로 고쳐서, 차례로 만드는 동안 화면이 다시 그려지기 전에도 최신 상태를 읽을 수 있게
  const patch = (key: string, p: Partial<BasketItem>) => {
    const f = (list: BasketItem[]) => list.map((it) => (it.key === key ? { ...it, ...p } : it));
    itemsRef.current = f(itemsRef.current);
    setItems(f);
  };
  const remove = (key: string) => setItems((list) => list.filter((it) => it.key !== key));

  const todo = items.filter((it) => it.status === "wait" || it.status === "fail");
  /** 만들었고 아직 초안에 안 넣은 학생이 있는 문제 */
  const unsent = items.filter((it) => it.status === "done" && it.students.some((s) => !(it.sent ?? []).includes(s)));
  const total = todo.length * (1 + basic + advanced);

  /** 만든 문제를 학생마다 숙제 초안에 넣는다 */
  const sendDrafts = async () => {
    const list = itemsRef.current.filter((it) => it.status === "done" && it.ids?.length);
    const byStudent = new Map<string, string[]>();
    const sending = new Map<string, string[]>();
    for (const it of list) {
      const ids = withOriginal ? it.ids! : it.ids!.slice(1);
      const who = it.students.filter((s) => !(it.sent ?? []).includes(s));
      if (!who.length || !ids.length) continue;
      sending.set(it.key, who);
      for (const s of who) byStudent.set(s, [...(byStudent.get(s) ?? []), ...ids]);
    }
    if (!byStudent.size) return null;
    const r = await bookDraftsAction({ assign: [...byStudent].map(([studentId, problemIds]) => ({ studentId, problemIds })), title, dueDate: due });
    if ("error" in r) return { ok: false, text: r.error };
    const ok = new Set(r.added.map((a) => a.studentId));
    setItems((cur) => cur.map((it) => (sending.has(it.key) ? { ...it, sent: [...new Set([...(it.sent ?? []), ...sending.get(it.key)!.filter((s) => ok.has(s))])] } : it)));
    return {
      ok: true,
      text: r.added.length ? `${r.added.length}명의 숙제 초안에 넣었어요. 숙제 초안에서 확인하고 승인하면 학생에게 나가요.` : "숙제 초안에 넣은 문제가 없어요.",
      lines: [
        ...r.added.map((a) => `${nameOf(a.studentId)}: ${a.problems}문제${a.appended ? " (검토 중이던 초안 뒤에 붙였어요)" : ""}`),
        ...r.skipped.map((x) => `${nameOf(x.studentId)}: ${x.reason}`),
      ],
    };
  };

  /** 고른 문제를 하나씩 차례로 만들고, 다 끝나면 학생별 숙제 초안에 넣는다 */
  const runAll = async () => {
    if (!doc || running) return;
    setRunning(true);
    setMsg(null);
    const keys = todo.map((it) => it.key);
    let made = 0;
    let failed = 0;
    for (const key of keys) {
      const it = itemsRef.current.find((x) => x.key === key);
      if (!it || (it.status !== "wait" && it.status !== "fail")) continue;
      patch(key, { status: "read", error: undefined });
      try {
        const img = await cropPage(await doc.getPage(it.page), it.rect);
        let text = it.text;
        if (!text) {
          const o = await ocrAction(img.b64);
          if ("error" in o) throw new Error(o.error);
          text = o.text;
          patch(key, { text });
        }
        patch(key, { status: "make" });
        const r = await bookMakeAction({ bookId, page: it.page, ...it.rect, text, imageB64: img.b64, basic, advanced, groupId: it.groupId });
        if (!r.ok) throw new Error(r.error);
        patch(key, { status: "done", ids: r.ids, label: r.label, failed: r.failed });
        made++;
        onMade();
      } catch (e) {
        failed++;
        const m = e instanceof Error && e.message && !/fetch|network|server/i.test(e.message) ? e.message : "연결이 끊겼거나 시간이 너무 걸렸어요. 다시 눌러 주세요.";
        patch(key, { status: "fail", error: m, groupId: newGroupId() });
      }
    }
    let draft: { ok: boolean; text: string; lines?: string[] } | null = null;
    try {
      draft = await sendDrafts();
    } catch {
      draft = { ok: false, text: "숙제 초안에 넣지 못했어요. 아래 '숙제 초안에 넣기'를 다시 눌러 주세요." };
    }
    const head = `${made}문제를 문제 은행에 저장했어요.${failed ? ` ${failed}문제는 만들지 못했어요. 빨간 줄의 '다시'를 눌러 주세요.` : ""}`;
    setMsg(draft ? { ok: draft.ok && !failed, text: `${head} ${draft.text}`, lines: draft.lines } : { ok: !failed, text: head });
    setRunning(false);
  };

  const sendOnly = async () => {
    setRunning(true);
    try {
      setMsg(await sendDrafts());
    } catch {
      setMsg({ ok: false, text: "숙제 초안에 넣지 못했어요. 다시 눌러 주세요." });
    }
    setRunning(false);
  };

  if (!items.length)
    return (
      <section className="card text-sm text-ink-soft">
        <p className="font-semibold text-ink">여러 문제를 한 번에</p>
        <p className="mt-1">
          문제를 네모로 고른 뒤 <b className="text-ink">목록에 담기</b>를 누르면 여기에 쌓여요. 다른 쪽으로 넘겨 가며 계속 담고, 문제마다 학생을 정한 뒤 한 번에 만들 수 있어요.
        </p>
      </section>
    );

  return (
    <section className="card space-y-4">
      <div className="flex flex-wrap items-baseline gap-2">
        <h2 className="font-semibold">고른 문제</h2>
        <span className="text-sm text-ink-soft">{items.length}개</span>
        {items.some((it) => it.status === "done") && !running && (
          <button
            type="button"
            className="ml-auto text-xs text-ink-soft underline-offset-4 hover:underline"
            onClick={() => setItems((list) => list.filter((it) => it.status !== "done" || it.students.some((s) => !(it.sent ?? []).includes(s))))}
          >
            다 끝난 문제 목록에서 지우기
          </button>
        )}
      </div>

      <ol className="space-y-2">
        {items.map((it, i) => {
          const busy = it.status === "read" || it.status === "make";
          return (
            <li key={it.key} className={`rounded-xl border p-3 ${it.status === "fail" ? "border-bad/60" : "border-line"}`}>
              <div className="flex gap-3">
                <button type="button" onClick={() => onGo(it.page)} className="shrink-0" title="이 쪽으로 가기">
                  {thumbs[it.key] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumbs[it.key]} alt={`고른 문제 ${i + 1}`} className="h-20 w-28 rounded border border-line bg-white object-contain sm:w-40" />
                  ) : (
                    <span className="flex h-20 w-28 items-center justify-center rounded border border-line text-xs text-ink-faint sm:w-40">…</span>
                  )}
                </button>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-white">{i + 1}</span>
                    <button type="button" className="text-ink-soft hover:underline" onClick={() => onGo(it.page)}>
                      {it.page - offset}쪽
                    </button>
                    {it.status === "wait" && <span className="text-xs text-ink-faint">{it.text ? "전에 읽은 글자 있음" : "대기"}</span>}
                    {it.status === "read" && (
                      <span className="flex items-center gap-1 text-xs text-ink-soft">
                        <Spinner /> 글자 읽는 중…
                      </span>
                    )}
                    {it.status === "make" && (
                      <span className="flex items-center gap-1 text-xs text-ink-soft">
                        <Spinner /> 유사문제 만드는 중… (보통 30~90초)
                      </span>
                    )}
                    {it.status === "done" && (
                      <span className="text-xs text-good">
                        저장함 · {it.ids?.length ?? 0}문제{it.label ? ` · ${it.label}` : ""}
                        {it.failed ? ` (${it.failed}문제는 실패)` : ""}
                      </span>
                    )}
                    {it.status === "fail" && <span className="text-xs text-bad">{it.error}</span>}
                    <span className="ml-auto flex items-center gap-1">
                      {it.status === "done" && it.ids?.[0] && (
                        <Link href={`/teacher/bank/${it.ids[0]}`} className="btn-soft px-2.5 py-1 text-xs">
                          은행에서 보기
                        </Link>
                      )}
                      {!busy && (
                        <button type="button" className="rounded p-1 text-ink-faint hover:bg-surface-2 hover:text-ink" onClick={() => remove(it.key)} aria-label="목록에서 빼기">
                          <IconX className="h-4 w-4" />
                        </button>
                      )}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-ink-soft">학생</span>
                    {it.students.length ? (
                      it.students.map((s) => (
                        <span key={s} className={`rounded-full px-2 py-0.5 ${(it.sent ?? []).includes(s) ? "bg-good/15 text-good" : "bg-accent-soft"}`}>
                          {nameOf(s)}
                          {(it.sent ?? []).includes(s) ? " ✓" : ""}
                        </span>
                      ))
                    ) : (
                      <span className="text-ink-faint">안 정함 (문제 은행에만 저장)</span>
                    )}
                    <button type="button" className="btn-soft px-2.5 py-1 text-xs" onClick={() => setOpen(open === it.key ? null : it.key)}>
                      {open === it.key ? "닫기" : "학생 정하기"}
                    </button>
                  </div>
                </div>
              </div>
              {open === it.key && (
                <div className="mt-3 space-y-3 border-t border-line pt-3">
                  <StudentPicker students={students} picked={new Set(it.students)} onChange={(n) => patch(it.key, { students: [...n] })} />
                  {items.length > 1 && (
                    <button
                      type="button"
                      className="text-xs text-accent underline"
                      onClick={() => setItems((list) => list.map((x) => ({ ...x, students: [...it.students] })))}
                    >
                      이 학생들을 모든 문제에 똑같이 넣기
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <div className="space-y-3 border-t border-line pt-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <span className="text-ink-soft">문제마다</span>
          <label className="flex items-center gap-2">
            <span className="text-ink-soft">기본 다지기</span>
            <select value={basic} onChange={(e) => setBasic(Number(e.target.value))} className="field w-auto py-1.5">
              {COUNT_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}개
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="text-ink-soft">실력 키우기</span>
            <select value={advanced} onChange={(e) => setAdvanced(Number(e.target.value))} className="field w-auto py-1.5">
              {COUNT_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}개
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={withOriginal} onChange={(e) => setWithOriginal(e.target.checked)} className="h-4 w-4 accent-accent" />
            숙제에 원본 문제도 넣기
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-ink-soft">숙제 이름 (승인하면 뒤에 학생 이름이 붙어요)</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={40} className="field" />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-ink-soft">마감일</span>
            <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className="field" />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-ink-soft">
            하나씩 차례로 만들어서 문제마다 1분쯤 걸려요. 다 만들면 학생마다 숙제 초안에 넣어요. 학생에게는 선생님이 승인하기 전까지 아무것도 안 나가요.
          </p>
          <div className="ml-auto flex flex-wrap gap-2">
            {!todo.length && unsent.length > 0 && (
              <button type="button" className="btn-main" disabled={running} onClick={sendOnly}>
                {running ? <Spinner /> : null} 숙제 초안에 넣기
              </button>
            )}
            {todo.length > 0 && (
              <button type="button" className="btn-main" disabled={!doc || running} onClick={runAll}>
                {running ? <Spinner /> : <IconSparkle />}
                {running ? "만드는 중… 이 창을 닫지 마세요" : `${todo.length}문제 한 번에 만들기 (약 ${total}문제)`}
              </button>
            )}
          </div>
        </div>
        {msg && (
          <div className={`rounded-xl px-3 py-2 text-sm ${msg.ok ? "bg-accent-soft" : "bg-bad-soft text-bad"}`}>
            <p>{msg.text}</p>
            {!!msg.lines?.length && (
              <ul className="mt-1 list-disc pl-5 text-ink-soft">
                {msg.lines.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            )}
            <Link href="/teacher/homework/drafts" className="mt-2 inline-block font-medium text-accent underline">
              숙제 초안 보러 가기
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
