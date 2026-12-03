import type { Course, Day } from "../types.ts";
import { PeriodCell } from "./PeriodCell.tsx";

type TimetableGridProps = {
  courses: Course[];
  onSelect?: (course: Course) => void; // 授業を押したときに呼ぶ（省略できる）
};

// 列は曜日、行は時限から作る（授業のない曜日や時限があっても 5列×6行のまま）
const days: { day: Day; label: string }[] = [
  { day: 1, label: "月" },
  { day: 2, label: "火" },
  { day: 3, label: "水" },
  { day: 4, label: "木" },
  { day: 5, label: "金" },
];
const periods = [1, 2, 3, 4, 5, 6];

// 月〜金 × 1〜6限の時間割の表
export function TimetableGrid({ courses, onSelect }: TimetableGridProps) {
  return (
    <table className="w-full min-w-[640px] table-fixed border-collapse">
      <thead>
        <tr>
          {/* 左上のマス。左端の列が時限の列だと、読み上げにだけ伝える */}
          <th scope="col" className="w-14 border border-slate-300 bg-slate-100 p-1">
            <span className="sr-only">時限</span>
          </th>
          {days.map(({ day, label }) => (
            <th key={day} scope="col" className="border border-slate-300 bg-slate-100 p-1">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {periods.map((period) => (
          <tr key={period}>
            <th scope="row" className="border border-slate-300 bg-slate-100 p-1">
              {period}限
            </th>
            {days.map(({ day }) => (
              <PeriodCell
                key={day}
                onSelect={onSelect}
                courses={courses.filter((course) => course.day === day && course.period === period)}
              />
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
