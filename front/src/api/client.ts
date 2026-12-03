// API へ送る共通の関数。fetch を呼ぶのはこのファイルの send だけ
// ログイン中かどうかはセッションの Cookie で決まる（Sanctum の SPA 認証）。データを変える送信には CSRF トークンを付ける

// 失敗の理由：通信できない・ログインしていない（401）・見つからない（404）・API のほかの失敗・形の不備
export type FailReason = "network" | "unauthorized" | "notFound" | "server" | "invalid";

// 取得の結果
export type ApiResult<T> = { ok: true; data: T } | { ok: false; reason: FailReason };

// 422 のときの、項目ごとのエラーの文（エラーのない項目はキーがない）
export type FieldErrors = Partial<Record<string, string[]>>;

export function isObject(value: unknown): value is object {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// 401 を受けたときに呼ぶ関数（ログイン状態を「ログインしていない」に変える。AuthProvider が登録する）
let unauthorizedHandler: (() => void) | null = null;
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

// Cookie の XSRF-TOKEN を読む。値は符号化されている（= が %3D など）ので戻してから使う
function readXsrfToken(): string | null {
  for (const part of document.cookie.split("; ")) {
    if (part.startsWith("XSRF-TOKEN=")) return decodeURIComponent(part.slice("XSRF-TOKEN=".length));
  }
  return null;
}

type Method = "GET" | "POST" | "PATCH" | "DELETE";

function send(url: string, method: Method, body: unknown): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = readXsrfToken();
  if (method !== "GET" && token !== null) headers["X-XSRF-TOKEN"] = token;
  return fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "same-origin",
  });
}

// CSRF トークンの Cookie を Laravel に入れてもらう
async function refreshCsrfCookie(): Promise<void> {
  await send("/sanctum/csrf-cookie", "GET", undefined);
}

// API に送る。通信できなければ例外を投げる（呼ぶ側で "network" にする）
export async function apiFetch(url: string, method: Method = "GET", body?: unknown): Promise<Response> {
  if (method !== "GET" && readXsrfToken() === null) await refreshCsrfCookie();
  let response = await send(url, method, body);
  // 419（トークンが古い）なら、トークンをもらい直して1回だけ送り直す
  if (response.status === 419) {
    await refreshCsrfCookie();
    response = await send(url, method, body);
  }
  if (response.status === 401 && unauthorizedHandler !== null) unauthorizedHandler();
  return response;
}

// 本文を JSON として読む（読めなければ null）
export async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

// 422 の本文から errors を取り出す（形が合わない項目は捨てる）
export function toFieldErrors(body: unknown): FieldErrors {
  const errors: FieldErrors = {};
  if (!isObject(body) || !("errors" in body) || !isObject(body.errors)) return errors;
  for (const [key, value] of Object.entries(body.errors)) {
    if (Array.isArray(value)) {
      errors[key] = value.filter((message): message is string => typeof message === "string");
    }
  }
  return errors;
}

// ステータスから失敗の理由を決める（成功なら null）
export function failReasonOf(response: Response): FailReason | null {
  if (response.status === 401) return "unauthorized";
  if (response.status === 404) return "notFound";
  if (!response.ok) return "server";
  return null;
}

// GET して { "data": ... } の中身を check で確かめる
export async function getData<T>(url: string, check: (data: unknown) => data is T): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await apiFetch(url);
  } catch {
    return { ok: false, reason: "network" };
  }
  const reason = failReasonOf(response);
  if (reason !== null) return { ok: false, reason };
  const body = await readJson(response);
  if (!isObject(body) || !("data" in body) || !check(body.data)) return { ok: false, reason: "invalid" };
  return { ok: true, data: body.data };
}
