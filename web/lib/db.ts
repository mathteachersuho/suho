import "server-only";
import postgres from "postgres";

// Supabase 연결 주소는 서버 환경변수(DATABASE_URL)에만 둔다. 화면(브라우저)에는 절대 보내지 않는다.
// 트랜잭션 풀러(포트 6543)는 prepared statement를 지원하지 않으므로 prepare: false.
const globalForDb = globalThis as unknown as { sql?: postgres.Sql; lastUse?: number };

/**
 * Vercel 서버는 요청이 없으면 잠들었다가 다음 요청에 깨어난다. 잠든 동안 Supabase 쪽에서 끊긴 연결을
 * 깨어난 뒤 그대로 쓰면, 질문을 보내도 대답이 오지 않아 화면이 한참 멈출 수 있다 (2026-11-29 로그인 멈춤).
 * 그래서 이만큼 쉬었다가 다시 쓰면 새 연결 묶음을 만든다. 예전 묶음은 끊지 않고 그대로 두어
 * 아직 쓰고 있는 일(문제 점검 등)은 끝까지 쓰고, 쉬는 연결은 idle_timeout 뒤 스스로 닫힌다.
 */
const FRESH_AFTER_MS = 15_000;

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL 환경변수가 설정되지 않았습니다.");
  return postgres(url, { prepare: false, max: 5, idle_timeout: 20, connect_timeout: 10 });
}

export function db() {
  const now = Date.now();
  if (!globalForDb.sql || now - (globalForDb.lastUse ?? 0) > FRESH_AFTER_MS) globalForDb.sql = connect();
  globalForDb.lastUse = now;
  return globalForDb.sql;
}
