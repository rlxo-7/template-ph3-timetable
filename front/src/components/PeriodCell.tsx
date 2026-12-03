import type { Course } from "../types.ts";
import { CourseCard } from "./CourseCard.tsx";

type PeriodCellProps = {
  courses: Course[]; // このコマに入る授業（0件のこともある）
  onSelect?: (course: Course) => void;
};

// 1コマのマス：授業が無ければ「—」、あればその数だけカードを並べる
export function PeriodCell({ courses, onSelect }: PeriodCellProps) {
  if (courses.length === 0) {
    return <td className="border border-slate-300 p-1 text-center text-slate-400">—</td>;
  }
  return (
    <td className="border border-slate-300 p-1 align-top">
      <div className="flex flex-col gap-1">
        {courses.map((course) => (
          <CourseCard key={course.id} course={course} onSelect={onSelect} />
        ))}
      </div>
    </td>
  );
}
