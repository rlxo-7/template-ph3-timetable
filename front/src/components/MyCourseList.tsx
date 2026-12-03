import { statusLabels, type Entry } from "../api/entries.ts";

type MyCourseListProps = {
  entries: Entry[]; // 自分の時間割（申請）
  onRemove: (entry: Entry) => void; // 「外す」を押した申請を渡す先
};

// 自分の時間割の一覧と、合計単位数（申請中と承認の合計。却下は数えない）
export function MyCourseList({ entries, onRemove }: MyCourseListProps) {
  const totalCredits = entries
    .filter((entry) => entry.status !== "rejected")
    .reduce((sum, entry) => sum + entry.course.credits, 0);

  return (
    <section>
      <p className="font-bold">合計 {totalCredits} 単位</p>
      <ul className="mt-2 flex flex-col gap-1">
        {entries.map((entry) => (
          <li key={entry.id} className="flex items-center gap-2">
            <span>{entry.course.name}</span>
            <span className="rounded bg-slate-100 px-1 text-xs">{statusLabels[entry.status]}</span>
            <button type="button" onClick={() => onRemove(entry)}
              className="rounded border border-slate-300 px-2 text-sm">
              外す
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
