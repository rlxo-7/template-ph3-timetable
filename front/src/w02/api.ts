// W2 の POSSE課題：型 LoadResult と、関数 isCourse・loadCourses
import type { Course } from "../w01/timetable.ts";
import type { FetchFn } from "./fake-api.ts";

// 読み込みの結果：成功なら授業の配列、失敗なら理由（形が合わないときだけ id の一覧も持つ）
export type LoadResult =
  | { ok: true; courses: Course[] }
  | { ok: false; reason: "server" | "network" }
  | { ok: false; reason: "invalid"; ids: number[] };

// 数で、しかも NaN や Infinity でない値だけ true（typeof NaN も "number" なので、Number.isFinite でも確かめる）
function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

// W1 の Course の形に合う値だけ true を返す
export function isCourse(value: unknown): value is Course {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  if (
    !("id" in value) || !("code" in value) || !("name" in value) || !("teacher" in value) ||
    !("day" in value) || !("period" in value) || !("room" in value) || !("credits" in value) ||
    !("required" in value)
  ) {
    return false;
  }
  return (
    isFiniteNumber(value.id) &&
    typeof value.code === "string" &&
    typeof value.name === "string" &&
    (typeof value.teacher === "string" || value.teacher === null) &&
    (value.day === 1 || value.day === 2 || value.day === 3 || value.day === 4 || value.day === 5) &&
    isFiniteNumber(value.period) &&
    typeof value.room === "string" &&
    isFiniteNumber(value.credits) &&
    typeof value.required === "boolean"
  );
}

// 形が合わなかった値から、数として読める id を取り出す（無ければ undefined）
function idOf(value: unknown): number | undefined {
  if (typeof value === "object" && value !== null && "id" in value && isFiniteNumber(value.id)) {
    return value.id;
  }
  return undefined;
}

// /api/courses を取りに行き、中身を確かめてから返す
export async function loadCourses(fetchFn: FetchFn): Promise<LoadResult> {
  let response: Response;
  try {
    response = await fetchFn("/api/courses");
  } catch {
    return { ok: false, reason: "network" };
  }
  if (!response.ok) return { ok: false, reason: "server" };

  // 本文が JSON として読めないときは、通信の失敗ではなく形の問題として扱う
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { ok: false, reason: "invalid", ids: [] };
  }
  if (!Array.isArray(body)) return { ok: false, reason: "invalid", ids: [] };

  // 1件でも形が合わなければ、全体を失敗にする
  const invalid = body.filter((value) => !isCourse(value));
  if (invalid.length > 0) {
    const ids = invalid.map(idOf).filter((id) => id !== undefined);
    return { ok: false, reason: "invalid", ids };
  }
  return { ok: true, courses: body.filter(isCourse) };
}
