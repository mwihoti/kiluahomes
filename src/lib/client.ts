import { type Source } from "./types";
export async function request<T>(
  url: string,
  data?: unknown,
  method = data ? "POST" : "GET",
): Promise<T> {
  const res = await fetch("/api/" + url, {
    method,
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "Please retry.");
  return result;
}
export function tracking() {
  const q = new URLSearchParams(location.search);
  const current: Source = {};
  for (const key of [
    "ref",
    "utm_source",
    "utm_medium",
    "utm_campaign",
  ] as const) {
    const value = q.get(key);
    if (value && /^[\w .-]{1,80}$/.test(value)) current[key] = value;
  }
  let first = current,
    last = current;
  try {
    const saved = sessionStorage.getItem("kilua-first");
    if (saved) first = JSON.parse(saved);
    else if (Object.keys(current).length)
      sessionStorage.setItem("kilua-first", JSON.stringify(current));
    if (Object.keys(current).length)
      sessionStorage.setItem("kilua-last", JSON.stringify(current));
    else last = JSON.parse(sessionStorage.getItem("kilua-last") || "{}");
  } catch {}
  return { first, last };
}
export const hasMedia = process.env.NEXT_PUBLIC_LOCAL_MEDIA === "true";
export const asset = (id: number) =>
  id < 0 || !hasMedia ? "/villa.webp" : "/assets/" + id + ".webp";
