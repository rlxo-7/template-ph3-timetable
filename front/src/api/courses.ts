// 授業の API を呼ぶところ。画面の部品や App.tsx からは fetch を直接呼ばず、ここの関数を使う
import type { Course } from "../types.ts";
import { isCourse } from "../w02/api.ts";

// レビュー1件（GET /api/courses/{id} の reviews の中身）
export type Review = {
  id: number;
  body: string;
  author: string;
  created_at: string;
};

// 授業の詳細：一覧の9つの列に、タグ名とレビューが付く
export type CourseDetail = Course & {
  tags: string[];
  reviews: Review[];
};

// 失敗の理由：通信できない・見つからない（404）・API のほかの失敗・形の不備
export type FailReason = "network" | "notFound" | "server" | "invalid";

// 取得の結果
export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: FailReason };

function isObject(value: unknown): value is object {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isReview(value: unknown): value is Review {
  return (
    isObject(value) &&
    "id" in value && typeof value.id === "number" &&
    "body" in value && typeof value.body === "string" &&
    "author" in value && typeof value.author === "string" &&
    "created_at" in value && typeof value.created_at === "string" &&
    // 文字でも日時として読めないもの（"not-a-date" など）は通さない
    !Number.isNaN(Date.parse(value.created_at))
  );
}

export function isCourseDetail(value: unknown): value is CourseDetail {
  return (
    isCourse(value) &&
    "tags" in value && Array.isArray(value.tags) && value.tags.every((tag) => typeof tag === "string") &&
    "reviews" in value && Array.isArray(value.reviews) && value.reviews.every(isReview)
  );
}

// { "data": ... } で包まれた本文を取り、中身を check で確かめる
async function getData<T>(url: string, check: (data: unknown) => data is T): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(url, { headers: { Accept: "application/json" } });
  } catch {
    return { ok: false, reason: "network" };
  }
  if (response.status === 404) return { ok: false, reason: "notFound" };
  if (!response.ok) return { ok: false, reason: "server" };

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { ok: false, reason: "invalid" };
  }
  if (!isObject(body) || !("data" in body) || !check(body.data)) {
    return { ok: false, reason: "invalid" };
  }
  return { ok: true, data: body.data };
}

// 1件でも形が合わなければ、全体を不備として扱う
function isCourseList(value: unknown): value is Course[] {
  return Array.isArray(value) && value.every(isCourse);
}

// GET /api/courses
export async function fetchCourses(): Promise<ApiResult<Course[]>> {
  const result = await getData("/api/courses", isCourseList);
  // 一覧の 404 は「見つからない授業」ではなく API の失敗なので、W6 の文言にする
  if (!result.ok && result.reason === "notFound") return { ok: false, reason: "server" };
  return result;
}

// GET /api/courses/{id}
export function fetchCourseDetail(id: number): Promise<ApiResult<CourseDetail>> {
  return getData(`/api/courses/${id}`, isCourseDetail);
}

// 登録・更新で送る値（W1 の Course から id を除いたもの）。
// 数の欄が空のときは null を送り、API に「必須です」と断ってもらう
export type CourseInput = {
  code: string;
  name: string;
  teacher: string | null;
  day: number | null;
  period: number | null;
  room: string;
  credits: number | null;
  required: boolean;
};

// 422 のときの、項目ごとのエラーの文（エラーのない項目はキーがない）
export type FieldErrors = Partial<Record<string, string[]>>;

// 登録・更新の結果：成功・値を断られた（422）・それ以外の失敗
export type SaveResult =
  | { ok: true; data: Course }
  | { ok: false; reason: "validation"; errors: FieldErrors }
  | { ok: false; reason: FailReason };

// 422 の本文から errors を取り出す（形が合わない項目は捨てる）
function toFieldErrors(body: unknown): FieldErrors {
  const errors: FieldErrors = {};
  if (!isObject(body) || !("errors" in body) || !isObject(body.errors)) return errors;
  for (const [key, value] of Object.entries(body.errors)) {
    if (Array.isArray(value)) {
      errors[key] = value.filter((message): message is string => typeof message === "string");
    }
  }
  return errors;
}

async function sendCourse(method: "POST" | "PATCH", url: string, input: CourseInput): Promise<SaveResult> {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      // 本文が JSON だという印を付ける（無いと Laravel が本文を読めない）
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(input),
    });
  } catch {
    return { ok: false, reason: "network" };
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  if (response.status === 422) return { ok: false, reason: "validation", errors: toFieldErrors(body) };
  if (response.status === 404) return { ok: false, reason: "notFound" };
  if (!response.ok) return { ok: false, reason: "server" };
  if (!isObject(body) || !("data" in body) || !isCourse(body.data)) return { ok: false, reason: "invalid" };
  return { ok: true, data: body.data };
}

// POST /api/courses
export function createCourse(input: CourseInput): Promise<SaveResult> {
  return sendCourse("POST", "/api/courses", input);
}

// PATCH /api/courses/{id}
export function updateCourse(id: number, input: CourseInput): Promise<SaveResult> {
  return sendCourse("PATCH", `/api/courses/${id}`, input);
}
