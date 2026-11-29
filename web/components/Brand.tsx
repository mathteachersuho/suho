/**
 * 로고: 아직 로고 그림 파일이 없어서 글자로 만든 로고.
 * 그림 파일이 생기면 public/ 에 넣고 Monogram 안을 <img> 로 바꾸면 앱 전체 로고가 바뀐다.
 */
export function Monogram({ size = 28 }: { size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-[30%] bg-gradient-to-br from-[#5b6cff] to-[#9b6bff] font-bold text-white shadow-sm"
      style={{ width: size, height: size, fontSize: size * 0.5, letterSpacing: "-0.04em" }}
      aria-hidden="true"
    >
      수
    </span>
  );
}

export const BRAND = "수원메가스터디";

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Monogram size={size} />
      <span className="text-[17px] font-bold tracking-[-0.03em] text-ink">{BRAND}</span>
    </span>
  );
}
