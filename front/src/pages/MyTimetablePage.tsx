import { useEffect, useState } from "react";
import type { Course } from "../types.ts";
import { createEntry, deleteEntry, fetchMyEntries, type Entry } from "../api/entries.ts";
import { errorMessages, type LoadState } from "../components/LoadState.ts";
import { AddCourseForm } from "../components/AddCourseForm.tsx";
import { MyCourseList } from "../components/MyCourseList.tsx";
import { TimetableGrid } from "../components/TimetableGrid.tsx";
import { useCourses } from "./useCourses.ts";

const dayLabels = { 1: "月", 2: "火", 3: "水", 4: "木", 5: "金" };

// / ：自分の時間割（ログインが要る。時間割は API から読み、授業を入れると申請になる）
export function MyTimetablePage() {
  const coursesState = useCourses();
  const [entriesState, setEntriesState] = useState<LoadState<Entry[]>>({ status: "loading" });
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    fetchMyEntries().then((result) => {
      if (ignore) return;
      setEntriesState(result.ok ? { status: "success", data: result.data } : { status: "error", reason: result.reason });
    });
    return () => {
      ignore = true;
    };
  }, []);

  const entries = entriesState.status === "success" ? entriesState.data : [];
  // 却下された申請は、表と同じコマの確かめには入れない
  const activeCourses = entries.filter((entry) => entry.status !== "rejected").map((entry) => entry.course);

  async function handleAdd(course: Course) {
    const sameSlot = activeCourses.find((my) => my.day === course.day && my.period === course.period);
    if (sameSlot !== undefined) {
      setNotice(`${dayLabels[course.day]}${course.period}にはすでに ${sameSlot.name} があります`);
      return;
    }
    const result = await createEntry(course.id);
    if (result.ok) {
      // 状態の配列は書き換えず、新しい配列を作る。
      // 続けて入れたときに前の分を消さないよう、変数の entries ではなく今の状態（prev）に足す
      setEntriesState((prev) =>
        prev.status === "success" ? { status: "success", data: [...prev.data, result.data] } : prev,
      );
      setNotice(null);
    } else if (result.reason === "validation") {
      setNotice(result.errors.course_id?.[0] ?? "申請できませんでした");
    } else if (result.reason !== "unauthorized") {
      // 401 のときは、ログイン状態が変わって /login へ移る
      setNotice(errorMessages[result.reason]);
    }
  }

  async function handleRemove(entry: Entry) {
    const result = await deleteEntry(entry.id);
    if (result.ok) {
      setEntriesState((prev) =>
        prev.status === "success" ? { status: "success", data: prev.data.filter((my) => my.id !== entry.id) } : prev,
      );
      setNotice(null);
    } else if (result.reason !== "unauthorized") {
      setNotice(errorMessages[result.reason]);
    }
  }

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">自分の時間割</h1>
      {coursesState.status === "error" && <p className="text-red-700">{errorMessages[coursesState.reason]}</p>}
      {/* 自分の時間割が届く前に入れると、同じコマの確かめが既存の申請を見落とすので、両方届いてから出す */}
      {coursesState.status === "success" && entriesState.status === "success" && (
        <AddCourseForm courses={coursesState.data} onAdd={handleAdd} />
      )}
      {/* 知らせの入れ物は常に置き、中の文だけを出し入れする（文が出たときに読み上げソフトが知らせてくれる） */}
      <div role="status">
        {notice !== null && <p className="rounded bg-amber-100 p-2 text-amber-800">{notice}</p>}
      </div>
      {entriesState.status === "loading" && <p>読み込み中</p>}
      {entriesState.status === "error" && <p className="text-red-700">{errorMessages[entriesState.reason]}</p>}
      {entriesState.status === "success" && (
        <>
          <MyCourseList entries={entries} onRemove={handleRemove} />
          <div className="overflow-x-auto">
            <TimetableGrid courses={activeCourses} />
          </div>
        </>
      )}
    </section>
  );
}
