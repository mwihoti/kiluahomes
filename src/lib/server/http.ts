import { ZodError } from "zod";
export class Failure extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function raw(req: Request, max = 8192) {
  const reader = req.body?.getReader();
  if (!reader) throw new Failure(422, "Missing body");
  let bytes = 0,
    result = "";
  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((bytes += value.length) > max)
      throw new Failure(413, "Request too large");
    result += decoder.decode(value, { stream: true });
  }
  return result + decoder.decode();
}
export async function body(req: Request) {
  const origin = req.headers.get("origin");
  const local =
    process.env.KH_SANDBOX === "true" &&
    (origin === "http://127.0.0.1:3000" ||
      origin === "http://localhost:3000") &&
    new URL(origin).host === req.headers.get("host");
  if (
    (!local && origin !== (process.env.APP_URL || new URL(req.url).origin)) ||
    req.headers.get("content-type")?.split(";")[0] !== "application/json"
  )
    throw new Failure(403, "Use the site form");
  try {
    return JSON.parse(await raw(req));
  } catch (e) {
    if (e instanceof Failure) throw e;
    throw new Failure(422, "Invalid JSON");
  }
}
export async function api(fn: () => Promise<unknown>, status = 200) {
  try {
    const result = await fn();
    return result instanceof Response
      ? result
      : Response.json(result, {
          status,
          headers: { "Cache-Control": "private, no-store" },
        });
  } catch (e) {
    const conflict = ["23505", "40001", "23P01"].includes(
      (e as { code?: string })?.code || "",
    );
    const [code, message] =
      e instanceof Failure
        ? [e.status, e.message]
        : e instanceof ZodError
          ? [
              422,
              "Check " + (e.issues[0].path.join(" ") || "your details") + ".",
            ]
          : conflict
            ? [
                409,
                "This record changed or the slot is taken. Refresh and try again.",
              ]
            : [503, "Temporarily unavailable. Please retry."];
    if (code >= 500) console.error("Kilua operation unavailable", code);
    return Response.json({ error: message }, { status: code });
  }
}
