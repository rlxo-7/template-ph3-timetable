import type { CourseDetail } from "../api/courses.ts";
import { errorMessages, type LoadState } from "./LoadState.ts";

type CourseDetailPanelProps = {
  state: LoadState<CourseDetail>;
};

// 授業の詳細：授業名・教室・担当・単位数・タグ・レビュー一覧
export function CourseDetailPanel({ state }: CourseDetailPanelProps) {
  if (state.status === "loading") return <p>読み込み中</p>;
  if (state.status === "error") return <p className="text-red-700">{errorMessages[state.reason]}</p>;

  const course = state.data;
  return (
    <article className="flex flex-col gap-2">
      <h2 className="text-lg font-bold">{course.name}</h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-sm">
        <dt className="text-slate-500">教室</dt>
        <dd>{course.room}</dd>
        <dt className="text-slate-500">担当</dt>
        <dd>{course.teacher ?? "担当未定"}</dd>
        <dt className="text-slate-500">単位数</dt>
        <dd>{course.credits} 単位</dd>
        <dt className="text-slate-500">タグ</dt>
        <dd>{course.tags.length === 0 ? "なし" : course.tags.join("、")}</dd>
      </dl>
      <h3 className="font-bold">レビュー</h3>
      {course.reviews.length === 0 ? (
        <p className="text-sm text-slate-500">まだレビューはありません</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {course.reviews.map((review) => (
            <li key={review.id} className="rounded border border-slate-200 p-2 text-sm">
              {/* 改行はそのまま出す。文字として出すので、タグは効かない */}
              <p className="whitespace-pre-wrap">{review.body}</p>
              <p className="mt-1 text-xs text-slate-500">
                {review.author}・{new Date(review.created_at).toLocaleString("ja-JP")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
