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

/**
 * 트랜잭션(여러 문장을 한 덩어리로). db().begin 대신 이것을 쓴다.
 * - 다른 일이 잡고 있는 줄을 15초 넘게 기다리지 않고 실패한다 (예전에는 2분까지 기다려 화면이 멈춘 듯했다).
 * - 서버가 트랜잭션 도중 잠들거나 꺼져 30초 넘게 아무것도 안 보내면 데이터베이스가 끊고 잡던 줄을 놓는다.
 * 안에서는 반드시 넘겨받은 sql 만 쓴다 (db()를 또 부르면 다른 연결이라 같은 덩어리가 아니고, 연결이 모자라면 서로 기다리다 멈춘다).
 */
export function tx<T>(fn: (sql: postgres.TransactionSql) => Promise<T>): Promise<T> {
  return db().begin(async (sql) => {
    await sql`select set_config('lock_timeout', '15s', true), set_config('idle_in_transaction_session_timeout', '30s', true)`;
    return fn(sql);
  }) as Promise<T>;
}
