// 自分の時間割（申請）の API
import type { Course } from "../types.ts";
import { isCourse } from "../w02/api.ts";
import {
  apiFetch, failReasonOf, getData, isObject, readJson, toFieldErrors,
  type ApiResult, type FailReason, type FieldErrors,
} from "./client.ts";

export type EntryStatus = "pending" | "approved" | "rejected";

// 申請1件
export type Entry = {
  id: number;
  status: EntryStatus;
  course: Course;
};

export const statusLabels: Record<EntryStatus, string> = {
  pending: "申請中",
  approved: "承認",
  rejected: "却下",
};

function isEntry(value: unknown): value is Entry {
  return (
    isObject(value) &&
    "id" in value && typeof value.id === "number" &&
    "status" in value && (value.status === "pending" || value.status === "approved" || value.status === "rejected") &&
    "course" in value && isCourse(value.course)
  );
}

function isEntryList(value: unknown): value is Entry[] {
  return Array.isArray(value) && value.every(isEntry);
}

// GET /api/me/entries
export function fetchMyEntries(): Promise<ApiResult<Entry[]>> {
  return getData("/api/me/entries", isEntryList);
}

export type EntrySaveResult =
  | { ok: true; data: Entry }
  | { ok: false; reason: "validation"; errors: FieldErrors }
  | { ok: false; reason: FailReason };

// POST /api/me/entries（申請者はログイン中の人で決まるので、授業の id だけを送る）
export async function createEntry(courseId: number): Promise<EntrySaveResult> {
  let response: Response;
  try {
    response = await apiFetch("/api/me/entries", "POST", { course_id: courseId });
  } catch {
    return { ok: false, reason: "network" };
  }
  const body = await readJson(response);
  if (response.status === 422) return { ok: false, reason: "validation", errors: toFieldErrors(body) };
  const reason = failReasonOf(response);
  if (reason !== null) return { ok: false, reason };
  if (!isObject(body) || !("data" in body) || !isEntry(body.data)) return { ok: false, reason: "invalid" };
  return { ok: true, data: body.data };
}

// DELETE /api/me/entries/{id}
export async function deleteEntry(id: number): Promise<{ ok: true } | { ok: false; reason: FailReason }> {
  let response: Response;
  try {
    response = await apiFetch(`/api/me/entries/${id}`, "DELETE");
  } catch {
    return { ok: false, reason: "network" };
  }
  const reason = failReasonOf(response);
  return reason === null ? { ok: true } : { ok: false, reason };
}
