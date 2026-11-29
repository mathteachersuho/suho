import type { Metadata } from "next";
import Link from "next/link";
import { IconArrow, IconClipboard } from "@/components/Icons";
import { studentHomeworkList } from "@/lib/homework";
import { dueLabel, todaySeoul } from "@/lib/hwFormat";
import { requireStudent } from "@/lib/session";
import EmptyState from "@/components/ui/EmptyState";
import StatusBadge from "@/components/ui/StatusBadge";

export const metadata: Metadata = { title: "숙제 · 수원메가스터디" };

export default async function MyHomework() {
  const me = await requireStudent();
  const list = await studentHomeworkList(me.studentId);
  const today = todaySeoul();
  const todo = list.filter((h) => !h.submittedCount);
  const done = list.filter((h) => h.submittedCount);

  const Row = ({ h }: { h: (typeof list)[number] }) => {
    const late = !h.submittedCount && h.dueDate && h.dueDate < today;
    return (
      <li>
        <Link href={`/student/homework/${h.hwId}`} className="flex items-center gap-3 px-5 py-4 hover:bg-surface-2">
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{h.title}</p>
            <p className="text-sm text-ink-soft">
              {h.problemCount}문제
              {h.dueDate && <span className={late ? "text-bad" : ""}> · {dueLabel(h.dueDate)}</span>}
            </p>
          </div>
          {h.submittedCount ? (
            <StatusBadge status="good" label="냈어요" right={`${h.correctCount}/${h.problemCount} 맞음`} />
          ) : (
            <>
              {late && <StatusBadge status="bad" label="마감 지남" />}
              <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-white">풀기</span>
            </>
          )}
          <IconArrow className="h-4 w-4 text-ink-faint" />
        </Link>
      </li>
    );
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">숙제</p>
        <h1 className="mt-1 page-title">{todo.length ? `풀 숙제 ${todo.length}개` : "밀린 숙제가 없어요"}</h1>
        <p className="mt-1 text-sm text-ink-soft">답만 적어서 내면 바로 채점돼요. 한 번 내면 다시 낼 수 없으니 꼼꼼히 확인하세요.</p>
      </div>
      {!list.length && (
        <EmptyState icon={<IconClipboard />} title="아직 받은 숙제가 없어요">
          선생님이 숙제를 내면 여기에 나타나요.
        </EmptyState>
      )}
      {todo.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-ink-soft">아직 안 낸 숙제</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {todo.map((h) => (
              <Row key={h.hwId} h={h} />
            ))}
          </ul>
        </section>
      )}
      {done.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-ink-soft">낸 숙제</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {done.map((h) => (
              <Row key={h.hwId} h={h} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
