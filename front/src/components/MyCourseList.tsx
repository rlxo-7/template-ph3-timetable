import type { Course } from "../types.ts";

type MyCourseListProps = {
  courses: Course[]; // 自分の時間割に入れた授業
  onRemove: (course: Course) => void; // 「外す」を押した授業を渡す先
};

// 自分の時間割に入れた授業の一覧と、合計単位数
export function MyCourseList({ courses, onRemove }: MyCourseListProps) {
  // 合計単位数は授業の一覧から計算する（別の状態にすると、表と数がずれるおそれがある）
  const totalCredits = courses.reduce((sum, course) => sum + course.credits, 0);

  return (
    <section>
      <p className="font-bold">合計 {totalCredits} 単位</p>
      <ul className="mt-2 flex flex-col gap-1">
        {courses.map((course) => (
          <li key={course.id} className="flex items-center gap-2">
            <span>{course.name}</span>
            <button
              type="button"
              onClick={() => onRemove(course)}
              className="rounded border border-slate-300 px-2 text-sm"
            >
              外す
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
