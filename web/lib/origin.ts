import "server-only";
import { headers } from "next/headers";

/** 지금 요청이 들어온 이 앱의 주소 (https://…). 서버가 스스로 다음 일을 부를 때 쓴다 */
export async function requestOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
