import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { useIsAdmin } from "../auth/RequireAdmin.tsx";
import { fetchCourseDetail, type CourseDetail } from "../api/courses.ts";
import type { LoadState } from "../components/LoadState.ts";
import { CourseDetailPanel } from "../components/CourseDetailPanel.tsx";
import { parseId } from "./parseId.ts";

// /courses/:id ：授業の詳細
export function CourseDetailPage() {
  const id = parseId(useParams().id);
  const isAdmin = useIsAdmin();
  // どの id の結果かも一緒に持つ。URL の id と違えば、まだ届いていない（読み込み中）とみなす
  const [loaded, setLoaded] = useState<{ id: number; state: LoadState<CourseDetail> } | null>(null);

  useEffect(() => {
    if (id === null) return; // 数でない id は API に送らない
    let ignore = false;
    fetchCourseDetail(id).then((result) => {
      if (ignore) return; // 別の授業に移ったあとに届いた応答は捨てる
      setLoaded({
        id,
        state: result.ok ? { status: "success", data: result.data } : { status: "error", reason: result.reason },
      });
    });
    return () => {
      ignore = true;
    };
  }, [id]);

  // Hooks をすべて呼んだあとで、出す画面を分ける
  const state: LoadState<CourseDetail> =
    id === null
      ? { status: "error", reason: "notFound" }
      : loaded !== null && loaded.id === id
        ? loaded.state
        : { status: "loading" };

  return (
    <section className="flex max-w-xl flex-col gap-3">
      <CourseDetailPanel state={state} />
      {isAdmin && state.status === "success" && (
        <Link to={`/courses/${state.data.id}/edit`} className="self-start text-blue-700 underline">
          この授業を更新する
        </Link>
      )}
    </section>
  );
}
