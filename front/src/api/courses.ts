// 授業の API を呼ぶところ。送るのは共通の apiFetch を通す（fetch を直接呼ばない）
import type { Course } from "../types.ts";
import { isCourse } from "../w02/api.ts";
import {
  apiFetch, failReasonOf, getData, isObject, readJson, toFieldErrors,
  type ApiResult, type FailReason, type FieldErrors,
} from "./client.ts";

export type { ApiResult, FailReason, FieldErrors };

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

// 登録・更新の結果：成功・値を断られた（422）・それ以外の失敗
export type SaveResult =
  | { ok: true; data: Course }
  | { ok: false; reason: "validation"; errors: FieldErrors }
  | { ok: false; reason: FailReason };

async function sendCourse(method: "POST" | "PATCH", url: string, input: CourseInput): Promise<SaveResult> {
  let response: Response;
  try {
    response = await apiFetch(url, method, input);
  } catch {
    return { ok: false, reason: "network" };
  }
  const body = await readJson(response);
  if (response.status === 422) return { ok: false, reason: "validation", errors: toFieldErrors(body) };
  const reason = failReasonOf(response);
  if (reason !== null) return { ok: false, reason };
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
