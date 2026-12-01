import { useState, type ChangeEvent, type FormEvent } from "react";
import type { Course, Day } from "../types.ts";

type AddCourseFormProps = {
  courses: Course[]; // 選べる授業（候補はここから作る）
  onAdd: (course: Course) => void; // 「時間割に入れる」で選んだ授業を渡す先
};

const dayOptions: { day: Day; label: string }[] = [
  { day: 1, label: "月" },
  { day: 2, label: "火" },
  { day: 3, label: "水" },
  { day: 4, label: "木" },
  { day: 5, label: "金" },
];

// セレクトの値は文字で届くので、1〜5 のどれかのときだけ Day にする（未選択の "" などは null）
function toDay(value: string): Day | null {
  const found = dayOptions.find((option) => String(option.day) === value);
  return found ? found.day : null;
}

// 曜日を選び、その曜日の授業から1つ選んで時間割に入れるフォーム
export function AddCourseForm({ courses, onAdd }: AddCourseFormProps) {
  const [selectedDay, setSelectedDay] = useState<Day | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  // 選んでいる曜日の授業だけを候補にする（状態から計算できるので状態にしない）
  const candidates = selectedDay === null ? [] : courses.filter((course) => course.day === selectedDay);
  const selectedCourse = candidates.find((course) => course.id === selectedId);

  function handleDayChange(event: ChangeEvent<HTMLSelectElement>) {
    setSelectedDay(toDay(event.target.value));
    setSelectedId(null); // 曜日を変えたら、授業は選び直す
  }

  function handleCourseChange(event: ChangeEvent<HTMLSelectElement>) {
    const id = Number(event.target.value);
    setSelectedId(event.target.value === "" || Number.isNaN(id) ? null : id);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // ページを読み込み直さない
    if (selectedCourse === undefined) return; // 選ぶ前に押しても何も足さない
    onAdd(selectedCourse);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2">
      <label className="flex flex-col text-sm">
        曜日
        <select
          value={selectedDay ?? ""}
          onChange={handleDayChange}
          className="rounded border border-slate-300 p-1"
        >
          <option value="">選んでください</option>
          {dayOptions.map(({ day, label }) => (
            <option key={day} value={day}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col text-sm">
        授業
        <select
          value={selectedId ?? ""}
          onChange={handleCourseChange}
          disabled={selectedDay === null}
          className="rounded border border-slate-300 p-1"
        >
          <option value="">選んでください</option>
          {candidates.map((course) => (
            <option key={course.id} value={course.id}>
              {course.period}限 {course.name}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        disabled={selectedCourse === undefined}
        className="rounded bg-blue-600 px-3 py-1 text-white disabled:bg-slate-300"
      >
        時間割に入れる
      </button>
    </form>
  );
}
