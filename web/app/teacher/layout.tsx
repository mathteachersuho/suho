import TopBar from "@/components/TopBar";
import { IconBook, IconChart, IconClipboard, IconDownload, IconHome, IconNote, IconSparkle, IconUsers } from "@/components/Icons";
import DbUpdateNotice from "@/components/DbUpdateNotice";
import { backupDue } from "@/lib/backup";
import { missingSchema } from "@/lib/schemaCheck";
import { requireTeacher } from "@/lib/session";
import { withTimeout } from "@/lib/timeout";

// 선생님 화면은 모두 로그인한 선생님에게 그때그때 DB를 읽어 보여 준다. 빌드 때 미리 만들지 않는다
// (미리 만들려다 DB를 기다리느라 빌드가 60초 한도를 넘겨 배포가 실패한 적이 있다)
export const dynamic = "force-dynamic";

export default async function TeacherLayout({ children }: LayoutProps<"/teacher">) {
  await requireTeacher();
  // 위쪽 메뉴의 작은 점·DB 업데이트 알림: 늦으면(5초) 없이 그린다
  const due = await withTimeout(backupDue(), 5000).catch(() => false);
  const missing = await withTimeout(missingSchema(), 5000).catch(() => [] as string[]);
  return (
    // data-role: 학생 화면은 포인트 색이 하늘색으로 바뀐다 (globals.css)
    <div data-role="teacher" className="flex flex-1 flex-col">
      <TopBar
        role="teacher"
        who="선생님"
        items={[
          { label: "홈", icon: <IconHome />, href: "/teacher", iconOnly: true },
          { label: "문제 만들기", icon: <IconSparkle />, href: "/teacher/create" },
          { label: "교재", icon: <IconNote />, href: "/teacher/books" },
          { label: "문제 은행", icon: <IconBook />, href: "/teacher/bank" },
          { label: "숙제", icon: <IconClipboard />, href: "/teacher/homework" },
          { label: "학생 관리", icon: <IconUsers />, href: "/teacher/students" },
          { label: "리포트", icon: <IconChart />, href: "/teacher/report" },
          { label: "백업", icon: <IconDownload />, href: "/teacher/backup", dot: due, iconOnly: true },
        ]}
      />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        {missing.length > 0 && <DbUpdateNotice missing={missing} />}
        {children}
      </main>
    </div>
  );
}
