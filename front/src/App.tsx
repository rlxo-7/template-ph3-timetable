// W3 からの画面の入口。pnpm dev で開くと、この App が表示される
import { useState } from "react";
import courseData from "./data/courses.json";
import type { Course } from "./types.ts";
import { isCourse } from "./w02/api.ts";
import { TimetableGrid } from "./components/TimetableGrid.tsx";
import { AddCourseForm } from "./components/AddCourseForm.tsx";
import { MyCourseList } from "./components/MyCourseList.tsx";

// 形の合わない授業はその授業だけ外し、残りを候補にする
const courses = courseData.filter(isCourse);

const dayLabels = { 1: "月", 2: "火", 3: "水", 4: "木", 5: "金" };

export default function App() {
  // 自分の時間割と知らせは、表・一覧・フォームのすべてに関わるので、共通の親の App に置く
  const [myCourses, setMyCourses] = useState<Course[]>([]);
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
    <main className="flex flex-col gap-4 p-4">
      <h1 className="text-xl font-bold">自分の時間割</h1>
      <AddCourseForm courses={courses} onAdd={handleAdd} />
      {/* 知らせの入れ物は常に置き、中の文だけを出し入れする（文が出たときに読み上げソフトが知らせてくれる） */}
      <div role="status">
        {notice !== null && <p className="rounded bg-amber-100 p-2 text-amber-800">{notice}</p>}
      </div>
      <MyCourseList courses={myCourses} onRemove={handleRemove} />
      {/* 表が画面に収まらないときは、表だけを横にスクロールさせる */}
      <div className="overflow-x-auto">
        <TimetableGrid courses={myCourses} />
      </div>
    </main>
  );
}
