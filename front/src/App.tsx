// W3 からの画面の入口。pnpm dev で開くと、この App が表示される
import { useEffect, useState } from "react";
import type { Course } from "./types.ts";
import { fetchCourseDetail, fetchCourses, type CourseDetail } from "./api/courses.ts";
import { errorMessages, type LoadState } from "./components/LoadState.ts";
import { TimetableGrid } from "./components/TimetableGrid.tsx";
import { CourseDetailPanel } from "./components/CourseDetailPanel.tsx";
import { AddCourseForm } from "./components/AddCourseForm.tsx";
import { MyCourseList } from "./components/MyCourseList.tsx";

const dayLabels = { 1: "月", 2: "火", 3: "水", 4: "木", 5: "金" };

export default function App() {
  // API から取った授業の一覧
  const [coursesState, setCoursesState] = useState<LoadState<Course[]>>({ status: "loading" });
  // 表で押した授業と、その詳細
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detailState, setDetailState] = useState<LoadState<CourseDetail>>({ status: "loading" });
  // W4：自分の時間割と、同じコマの知らせ
  const [myCourses, setMyCourses] = useState<Course[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  // 画面を開いたときに1回、一覧を取りに行く
  useEffect(() => {
    let ignore = false;
    fetchCourses().then((result) => {
      if (ignore) return;
      setCoursesState(result.ok ? { status: "success", data: result.data } : { status: "error", reason: result.reason });
    });
    return () => {
      ignore = true;
    };
  }, []);

  // 押した授業が変わるたびに詳細を取りに行く。
  // 別の授業に切り替わったら ignore を立て、前の授業の応答が後から届いても画面を上書きしない
  useEffect(() => {
    if (selectedId === null) return;
    let ignore = false;
    fetchCourseDetail(selectedId).then((result) => {
      if (ignore) return;
      setDetailState(result.ok ? { status: "success", data: result.data } : { status: "error", reason: result.reason });
    });
    return () => {
      ignore = true;
    };
  }, [selectedId]);

  function handleSelect(course: Course) {
    if (course.id === selectedId) return;
    setDetailState({ status: "loading" });
    setSelectedId(course.id);
  }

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
    <main className="flex flex-col gap-6 p-4">
      <section className="flex flex-col gap-2">
        <h1 className="text-xl font-bold">授業の一覧</h1>
        {coursesState.status === "loading" && <p>読み込み中</p>}
        {coursesState.status === "error" && <p className="text-red-700">{errorMessages[coursesState.reason]}</p>}
        {coursesState.status === "success" && coursesState.data.length === 0 && <p>授業はまだありません</p>}
        {coursesState.status === "success" && coursesState.data.length > 0 && (
          <div className="flex flex-col gap-4 lg:flex-row">
            {/* 表が画面に収まらないときは、表だけを横にスクロールさせる */}
            <div className="overflow-x-auto lg:flex-1">
              <TimetableGrid courses={coursesState.data} onSelect={handleSelect} />
            </div>
            <aside className="rounded border border-slate-300 p-3 lg:w-80">
              {selectedId === null ? (
                <p className="text-sm text-slate-500">表の授業を押すと、ここに詳細が出ます</p>
              ) : (
                <CourseDetailPanel state={detailState} />
              )}
            </aside>
          </div>
        )}
      </section>

      {coursesState.status === "success" && (
        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-bold">自分の時間割</h2>
          <AddCourseForm courses={coursesState.data} onAdd={handleAdd} />
          {/* 知らせの入れ物は常に置き、中の文だけを出し入れする（文が出たときに読み上げソフトが知らせてくれる） */}
          <div role="status">
            {notice !== null && <p className="rounded bg-amber-100 p-2 text-amber-800">{notice}</p>}
          </div>
          <MyCourseList courses={myCourses} onRemove={handleRemove} />
          <div className="overflow-x-auto">
            <TimetableGrid courses={myCourses} />
          </div>
        </section>
      )}
    </main>
  );
}
