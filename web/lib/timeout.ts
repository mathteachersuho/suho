/**
 * 정한 시간 안에 끝나지 않으면 실패로 돌린다. 데이터베이스가 잠깐 대답을 안 할 때
 * 화면이 끝없이 "확인 중…"으로 도는 대신, 안내를 보여 주거나 빈 값으로 넘어가게 한다.
 */
export class TimeoutError extends Error {
  constructor(label: string, ms: number) {
    super(`${label}: ${ms / 1000}초 안에 대답이 없어요`);
    this.name = "TimeoutError";
  }
}

export function withTimeout<T>(p: Promise<T>, ms: number, label = "데이터베이스"): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError(label, ms)), ms);
  });
  return Promise.race([p, limit]).finally(() => clearTimeout(timer));
}
