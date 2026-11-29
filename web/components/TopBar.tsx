import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { Logo } from "./Brand";
import { IconKey, IconLogout } from "./Icons";
import NavLinks from "./NavLinks";

/** dot = 확인할 것이 있다는 작은 점 */
/** iconOnly = 넓은 화면에서도 아이콘만 (글자는 마우스를 올리면·화면 읽기 프로그램에서 나옴). 메뉴가 한 줄에 들어가게 */
export type NavItem = { label: string; icon?: React.ReactNode; href?: string; dot?: boolean; iconOnly?: boolean };

const SIDE_BTN =
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink";

/**
 * 화면 위쪽 막대: 로고, 선생님/학생 라벨, 메뉴, (비밀번호 바꾸기), 나가기 버튼.
 * role 라벨은 포인트 색으로 칠해져서 선생님 화면(보라빛 파랑)과 학생 화면(하늘색)이 한눈에 구별된다.
 */
export default function TopBar({
  items,
  who,
  role,
  passwordHref,
}: {
  items: NavItem[];
  who: string;
  role: "teacher" | "student";
  passwordHref?: string;
}) {
  return (
    <header className="print:hidden sticky top-0 z-10 border-b border-line/70 bg-surface/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 pt-3 sm:h-16 sm:py-0">
        <Link href="/" aria-label="처음으로" className="flex items-center gap-2">
          <Logo size={26} />
          <span className="pill-accent">{role === "teacher" ? "선생님" : "학생"}</span>
        </Link>
        <div className="ml-auto flex items-center gap-1 sm:gap-2 sm:order-last">
          {role === "student" && <span className="hidden px-1 text-sm text-ink-soft sm:inline">{who}</span>}
          {passwordHref && (
            <Link href={passwordHref} className={SIDE_BTN}>
              <IconKey />
              비밀번호
            </Link>
          )}
          <form action={logout}>
            <button className={SIDE_BTN}>
              <IconLogout />
              나가기
            </button>
          </form>
        </div>
        <NavLinks items={items} />
      </div>
    </header>
  );
}
