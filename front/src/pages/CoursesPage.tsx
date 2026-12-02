import type { ChangeEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import type { Course, Day } from "../types.ts";
import { errorMessages } from "../components/LoadState.ts";
import { TimetableGrid } from "../components/TimetableGrid.tsx";
import { useCourses } from "./useCourses.ts";
import { useIsAdmin } from "../auth/RequireAdmin.tsx";

const dayOptions: { day: Day; label: string }[] = [
  { day: 1, label: "月" },
  { day: 2, label: "火" },
  { day: 3, label: "水" },
  { day: 4, label: "木" },
  { day: 5, label: "金" },
];

// URL の ?day= を読む。無いか空なら "all"、1〜5 なら Day、それ以外は "invalid"
function parseDay(value: string | null): Day | "all" | "invalid" {
  if (value === null || value === "") return "all";
  const found = dayOptions.find((option) => String(option.day) === value);
  return found ? found.day : "invalid";
}

// /courses ：授業の一覧（曜日の絞り込みは URL の ?day= に置く）
export function CoursesPage() {
  const coursesState = useCourses();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const isAdmin = useIsAdmin();

  // 絞り込みは URL から毎回読む（useState に写すと、戻るボタンで URL だけが戻ってしまう）
  const day = parseDay(searchParams.get("day"));

  function handleDayChange(event: ChangeEvent<HTMLSelectElement>) {
    // 「全部」なら ?day= を消して /courses に戻す
    setSearchParams(event.target.value === "" ? {} : { day: event.target.value });
  }

  function handleSelect(course: Course) {
    navigate(`/courses/${course.id}`);
  }

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">授業の一覧</h1>
      {/* 登録へのリンクは職員にだけ出す */}
      {isAdmin && (
        <Link to="/courses/new" className="self-start text-blue-700 underline">
          授業を登録する
        </Link>
      )}
      <label className="flex items-center gap-2 text-sm">
        曜日
        <select
          value={typeof day === "number" ? String(day) : ""}
          onChange={handleDayChange}
          className="rounded border border-slate-300 p-1"
        >
          <option value="">全部</option>
          {dayOptions.map((option) => (
            <option key={option.day} value={option.day}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      {day === "invalid" && <p className="text-amber-800">曜日の指定が正しくありません</p>}

      {coursesState.status === "loading" && <p>読み込み中</p>}
      {coursesState.status === "error" && <p className="text-red-700">{errorMessages[coursesState.reason]}</p>}
      {coursesState.status === "success" && coursesState.data.length === 0 && <p>授業はまだありません</p>}
      {coursesState.status === "success" && coursesState.data.length > 0 && (
        <div className="overflow-x-auto">
          <TimetableGrid
            courses={
              typeof day === "number" ? coursesState.data.filter((course) => course.day === day) : coursesState.data
            }
            onSelect={handleSelect}
          />
        </div>
      )}
    </section>
  );
}
