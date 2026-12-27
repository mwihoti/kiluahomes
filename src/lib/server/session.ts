import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { z } from "zod";
import { Failure } from "./http";
import { asRole, sandbox, privateWorkspace, type SQL } from "./db";
const denied = () => new Failure(401, "Sign in with an active staff account.");
export const sessionName = () =>
  privateWorkspace() ? "kh-private" : "kh-session";
async function localLogin() {
  if (!privateWorkspace()) return sandbox();
  if ((await headers()).get("host") !== "127.0.0.1:3001") throw denied();
  return true;
}
function sign(data: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw denied();
  return createHmac("sha256", secret).update(data).digest("base64url");
}
function auth() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  ).auth;
}
export async function login(data: unknown) {
  const { user, password, otp } = z
    .object({
      user: z.string().max(200),
      password: z.string().min(1).max(300),
      otp: z.string().max(6).optional(),
    })
    .parse(data);
  let token = "";
  if (await localLogin()) {
    if (
      (privateWorkspace() && user !== "owner") ||
      !process.env.STAFF_PASSWORD ||
      !timingSafeEqual(
        Buffer.from(sign("password:" + password)),
        Buffer.from(sign("password:" + process.env.STAFF_PASSWORD)),
      )
    )
      throw denied();
    await staff(user, async () => true);
    token = Buffer.from(JSON.stringify([user, Date.now() + 3600000])).toString(
      "base64url",
    );
    token += "." + sign(token);
  } else {
    const client = auth();
    const result = await client.signInWithPassword({ email: user, password });
    const factor = result.data.user?.factors?.find(
      (f) => f.status === "verified" && f.factor_type === "totp",
    );
    if (!factor || !otp) throw denied();
    const verified = await client.mfa.challengeAndVerify({
      factorId: factor.id,
      code: otp,
    });
    if (!verified.data) throw denied();
    token = verified.data.access_token;
    await staff(result.data.user!.id, async () => true);
  }
  (await cookies()).set(sessionName(), token, {
    httpOnly: true,
    sameSite: "strict",
    path: "/",
    secure:
      (!sandbox() && !privateWorkspace()) ||
      process.env.APP_URL?.startsWith("https:"),
    maxAge: 3600,
  });
  return { ok: true };
}
export async function identity() {
  const token = (await cookies()).get(sessionName())?.value;
  if (!token) throw denied();
  if (await localLogin()) {
    const [value, mac] = token.split(".");
    if (!value || sign(value) !== mac) throw denied();
    const [user, expiry] = JSON.parse(
      Buffer.from(value, "base64url").toString(),
    );
    if ((privateWorkspace() && user !== "owner") || expiry < Date.now())
      throw denied();
    return user as string;
  }
  const { data } = await auth().getUser(token);
  if (
    !data.user ||
    JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).aal !==
      "aal2"
  )
    throw denied();
  return data.user.id;
}
export type Member = {
  id: string;
  name: string;
  role: string;
  development: string;
  manager: boolean;
};
export async function staff<T>(
  actor: string,
  run: (sql: SQL, member: Member) => Promise<T>,
) {
  return asRole(
    "kh_staff",
    async (sql) => {
      const [me] = await sql<
        Member[]
      >`select id,name,role,development,kh.manager() manager from kh.members where id=kh.actor()`;
      if (!me) throw denied();
      return run(sql, me);
    },
    actor,
  );
}
export function manager(me: Member) {
  if (!me.manager) throw new Failure(403, "Coordinator access required.");
}
