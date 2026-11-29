import { redirect } from "next/navigation";
import TopBar from "@/components/TopBar";
import { IconHome, IconNote, IconClipboard, IconStar } from "@/components/Icons";
import { requireStudent } from "@/lib/session";
import { getStudent } from "@/lib/students";

export default async function StudentLayout({ children }: LayoutProps<"/student">) {
  const s = await requireStudent();
  const me = await getStudent(s.studentId);
  if (!me) redirect("/logout"); // 선생님이 지운 학생
  return (
    // data-role: 학생 화면은 포인트 색이 하늘색으로 바뀐다 (globals.css)
    <div data-role="student" className="flex flex-1 flex-col">
      <TopBar
        role="student"
        who={me.name || me.studentId}
        passwordHref="/student/password"
        items={[
          { label: "홈", icon: <IconHome />, href: "/student" },
          { label: "숙제", icon: <IconClipboard />, href: "/student/homework" },
          { label: "오답노트", icon: <IconNote />, href: "/student/wrong" },
          { label: "중요 문제", icon: <IconStar />, href: "/student/stars" },
        ]}
      />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
    </div>
  );
}
