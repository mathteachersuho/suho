import { after } from "next/server";
import { CRON_SIZE, processRun, startRun } from "@/lib/bankReview";
import { sameSecret } from "@/lib/password";

/**
 * 매일 문제 은행 자동 점검 (vercel.json crons: 매일 06:00 KST, 선생님 요청 2026-11-29).
 * 새로 만들었거나 고친 문제, 기준이 바뀐 문제, 30일 지난 문제만 골라서 보므로 볼 것이 없는 날은 바로 끝난다.
 * Vercel 이 `Authorization: Bearer <CRON_SECRET>` 을 붙여 부른다. CRON_SECRET 환경 변수가 없으면 열리지 않는다.
 * 멈춰 있는 점검이 있으면 그것을 이어서 하고, 없으면 새로 시작한다.
 */
export const maxDuration = 300;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  const auth = request.headers.get("authorization") ?? "";
  if (secret.length < 16) return new Response(null, { status: 404 });
  if (!auth.startsWith("Bearer ") || !sameSecret(auth.slice(7), secret)) return new Response(null, { status: 401 });
  const r = await startRun("cron", CRON_SIZE);
  if (r.ok && r.total > 0) {
    const origin = new URL(request.url).origin;
    after(() => processRun(r.runId, origin));
  }
  return Response.json(r);
}
