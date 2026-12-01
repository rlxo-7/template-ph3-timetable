// W3 からの画面の入口。pnpm dev で開くと、この App が表示される
import courseData from "./data/courses.json";
import { isCourse } from "./w02/api.ts";
import { TimetableGrid } from "./components/TimetableGrid.tsx";

// 形の合わない授業はその授業だけ外し、残りを表に出す
const courses = courseData.filter(isCourse);

export default function App() {
  return (
    <main className="p-4">
      <h1 className="mb-4 text-xl font-bold">時間割</h1>
      {/* 表が画面に収まらないときは、表だけを横にスクロールさせる */}
      <div className="overflow-x-auto">
        <TimetableGrid courses={courses} />
      </div>
    </main>
  );
}
