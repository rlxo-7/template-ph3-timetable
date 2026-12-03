// ログイン・ログアウト・ログイン中の人
import { apiFetch, failReasonOf, isObject, readJson, toFieldErrors, type FailReason, type FieldErrors } from "./client.ts";

export type User = {
  id: number;
  name: string;
  email: string;
  is_admin: boolean; // 教務課の職員なら true
};

function isUser(value: unknown): value is User {
  return (
    isObject(value) &&
    "id" in value && typeof value.id === "number" &&
    "name" in value && typeof value.name === "string" &&
    "email" in value && typeof value.email === "string" &&
    "is_admin" in value && typeof value.is_admin === "boolean"
  );
}

// { "data": {...} } で包まれていても、そのままでも読む
function pickUser(body: unknown): User | null {
  if (isUser(body)) return body;
  if (isObject(body) && "data" in body && isUser(body.data)) return body.data;
  return null;
}

export type UserResult = { ok: true; user: User } | { ok: false; reason: FailReason };

// GET /api/user（401 ならログインしていない）
export async function fetchUser(): Promise<UserResult> {
  let response: Response;
  try {
    response = await apiFetch("/api/user");
  } catch {
    return { ok: false, reason: "network" };
  }
  const reason = failReasonOf(response);
  if (reason !== null) return { ok: false, reason };
  const user = pickUser(await readJson(response));
  return user === null ? { ok: false, reason: "invalid" } : { ok: true, user };
}

export type LoginResult =
  | { ok: true; user: User }
  | { ok: false; reason: "validation"; errors: FieldErrors }
  | { ok: false; reason: FailReason };

// POST /api/login（成功したら、ログイン中の人を取り直して返す）
export async function login(email: string, password: string): Promise<LoginResult> {
  let response: Response;
  try {
    response = await apiFetch("/api/login", "POST", { email, password });
  } catch {
    return { ok: false, reason: "network" };
  }
  if (response.status === 422) return { ok: false, reason: "validation", errors: toFieldErrors(await readJson(response)) };
  const reason = failReasonOf(response);
  if (reason !== null) return { ok: false, reason };
  return fetchUser();
}

// POST /api/logout（成功なら true）
export async function logout(): Promise<boolean> {
  try {
    const response = await apiFetch("/api/logout", "POST");
    return response.ok;
  } catch {
    return false;
  }
}
