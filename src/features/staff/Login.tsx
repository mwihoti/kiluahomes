import { useState } from "react";
import { request } from "@/lib/client";
import { values } from "./types";
export function Login({
  demo,
  refresh,
}: {
  demo: boolean;
  refresh: () => void;
}) {
  const [error, set] = useState("");
  return (
    <form
      className="form board login"
      onSubmit={async (e) => {
        try {
          await request("staff/session", values(e));
          refresh();
        } catch (e) {
          set((e as Error).message);
        }
      }}
    >
      <h2>Staff sign in</h2>
      {demo && (
        <div className="notice">
          Use a test role and the local sandbox password.
        </div>
      )}
      <label>
        {demo ? "Account" : "Email"}
        {demo ? (
          <select name="user">
            {["owner", "daniel", "backup", "admin", "second", "outsider"].map(
              (r) => (
                <option key={r}>{r}</option>
              ),
            )}
          </select>
        ) : (
          <input type="email" required name="user" />
        )}
      </label>
      <label>
        Password
        <input
          autoComplete="current-password"
          name="password"
          type="password"
          required
        />
      </label>
      {!demo && (
        <label>
          Authenticator code
          <input name="otp" inputMode="numeric" required pattern="[0-9]{6}" />
        </label>
      )}
      {error && <div role="alert">{error}</div>}
      <button className="pill">Sign in</button>
    </form>
  );
}
