import { after } from "next/server";
import { cronTick, processRun } from "@/lib/bankReview";
import { sameSecret } from "@/lib/password";

/**
 * 새벽 문제 은행 자동 점검 (vercel.json crons: 새벽 4~8시 KST 사이 여러 번).
 * Vercel Hobby 는 cron 을 하루 한 번씩만, 그 시(時) 안 아무 때나 부른다. 그래서 같은 주소를 여러 시각으로 걸어 두고,
 * 부를 때마다 cronTick 이 할 일을 정한다: 처음이면 시작, 멈춰 있으면 이어서, 도는 중이거나 오늘 끝났으면 그냥 둔다.
 * 새로 만들었거나 고친 문제, 기준이 바뀐 문제, 30일 지난 문제만 골라서 보므로 볼 것이 없는 날은 바로 끝난다.
 * Vercel 이 `Authorization: Bearer <CRON_SECRET>` 을 붙여 부른다. CRON_SECRET 환경 변수가 없으면 열리지 않는다.
 */
export const maxDuration = 300;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  const auth = request.headers.get("authorization") ?? "";
  if (secret.length < 16) return new Response(null, { status: 404 });
  if (!auth.startsWith("Bearer ") || !sameSecret(auth.slice(7), secret)) return new Response(null, { status: 401 });
  const r = await cronTick();
  if (r.action === "start" || r.action === "resume") {
    const origin = new URL(request.url).origin;
    after(() => processRun(r.runId, origin));
  }
  return Response.json(r);
}
