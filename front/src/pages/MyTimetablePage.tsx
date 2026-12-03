import { useState } from "react";
import type { Course } from "../types.ts";
import { errorMessages } from "../components/LoadState.ts";
import { AddCourseForm } from "../components/AddCourseForm.tsx";
import { MyCourseList } from "../components/MyCourseList.tsx";
import { TimetableGrid } from "../components/TimetableGrid.tsx";
import { useLayoutContext } from "./Layout.tsx";
import { useCourses } from "./useCourses.ts";

const dayLabels = { 1: "月", 2: "火", 3: "水", 4: "木", 5: "金" };

// / ：自分の時間割（W4）
export function MyTimetablePage() {
  const coursesState = useCourses();
  const { myCourses, setMyCourses } = useLayoutContext();
  // 同じコマの知らせは、この画面の中だけで使う
  const [notice, setNotice] = useState<string | null>(null);

  function handleAdd(course: Course) {
    const sameSlot = myCourses.find((my) => my.day === course.day && my.period === course.period);
    if (sameSlot !== undefined) {
      setNotice(`${dayLabels[course.day]}${course.period}にはすでに ${sameSlot.name} があります`);
      return;
    }
    // 状態の配列は書き換えず、新しい配列を作る
    setMyCourses([...myCourses, course]);
    setNotice(null);
  }

  function handleRemove(course: Course) {
    setMyCourses(myCourses.filter((my) => my.id !== course.id));
  }

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">自分の時間割</h1>
      {coursesState.status === "loading" && <p>読み込み中</p>}
      {coursesState.status === "error" && <p className="text-red-700">{errorMessages[coursesState.reason]}</p>}
      {coursesState.status === "success" && <AddCourseForm courses={coursesState.data} onAdd={handleAdd} />}
      {/* 知らせの入れ物は常に置き、中の文だけを出し入れする（文が出たときに読み上げソフトが知らせてくれる） */}
      <div role="status">
        {notice !== null && <p className="rounded bg-amber-100 p-2 text-amber-800">{notice}</p>}
      </div>
      <MyCourseList courses={myCourses} onRemove={handleRemove} />
      <div className="overflow-x-auto">
        <TimetableGrid courses={myCourses} />
      </div>
    </section>
  );
}
