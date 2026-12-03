// W1 の POSSE課題：型 Day・Course と、関数 formatCourse・coursesOnDay・sortCourses

// 曜日：1 が月曜、5 が金曜
export type Day = 1 | 2 | 3 | 4 | 5;

// 授業1件（PH2 の courses テーブルと同じ形）
export type Course = {
  id: number;
  code: string;
  name: string;
  teacher: string | null; // 担当の先生が決まっていない授業は null
  day: Day;
  period: number;
  room: string;
  credits: number;
  required: boolean;
};

const dayLabels: Record<Day, string> = { 1: "月", 2: "火", 3: "水", 4: "木", 5: "金" };

// 「月1 プログラミング入門（J201/前田 光）」の形の文字にする
export function formatCourse(course: Course): string {
  const teacher = course.teacher ?? "担当未定";
  return `${dayLabels[course.day]}${course.period} ${course.name}（${course.room}/${teacher}）`;
}

// 指定した曜日の授業だけを返す
// 受け取る配列は readonly にして、関数の中で書き換えられないようにする
export function coursesOnDay(courses: readonly Course[], day: Day): Course[] {
  return courses.filter((course) => course.day === day);
}

// 曜日の順、同じ曜日なら時限の順に並べた新しい配列を返す（受け取った配列は並べ替えない）
export function sortCourses(courses: readonly Course[]): Course[] {
  return [...courses].sort((a, b) => a.day - b.day || a.period - b.period);
}
