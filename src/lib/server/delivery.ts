import { sandbox } from "./db";
export type Job = {
  id: string;
  kind: string;
  attempts: number;
  ref: string;
  code: string;
  email: string | null;
  active: boolean;
  channel: string;
  outdated: boolean;
};
export type Result =
  { provider: string } | { error: string; temporary: boolean };
export const delays = [1, 5, 15, 60];
export async function deliver(job: Job): Promise<Result> {
  if (sandbox()) return { provider: "test-" + job.id };
  if (
    !job.email ||
    !process.env.RESEND_API_KEY ||
    !process.env.APP_URL ||
    !process.env.MAIL_FROM
  )
    return { error: "configuration", temporary: false };
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(8000),
    headers: {
      Authorization: "Bearer " + process.env.RESEND_API_KEY,
      "Content-Type": "application/json",
      "Idempotency-Key": job.id,
    },
    body: JSON.stringify({
      from: process.env.MAIL_FROM,
      to: [job.email],
      subject: "Kilua Homes · " + job.kind + " · " + job.ref,
      text: [
        job.ref,
        job.code,
        job.channel,
        "Sign in to review",
        process.env.APP_URL + "/staff",
      ].join("\n"),
    }),
  });
  if (!response.ok)
    return {
      error: "provider-" + response.status,
      temporary:
        response.status === 429 ||
        response.status >= 500 ||
        response.status === 408,
    };
  const { id } = await response.json();
  if (typeof id !== "string") throw Error("No provider ID");
  return { provider: id };
}
