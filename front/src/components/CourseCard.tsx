import type { Course } from "../types.ts";

type CourseCardProps = {
  course: Course;
  onSelect?: (course: Course) => void; // 渡されたときだけ、カードを押せるようにする
};

// 授業1件のカード：授業名・教室・担当の先生と、必修なら「必修」を出す
export function CourseCard({ course, onSelect }: CourseCardProps) {
  const content = (
    <>
      <p className="font-bold">{course.name}</p>
      <p className="text-slate-600">
        {course.room} / {course.teacher ?? "担当未定"}
      </p>
      {course.required && (
        <span className="mt-1 inline-block rounded bg-rose-100 px-1 text-xs text-rose-700">必修</span>
      )}
    </>
  );
  const className = "w-full rounded border border-slate-300 bg-white p-2 text-left text-sm";

  if (onSelect === undefined) return <div className={className}>{content}</div>;
  return (
    <button type="button" onClick={() => onSelect(course)} className={`${className} hover:bg-blue-50`}>
      {content}
    </button>
  );
}
