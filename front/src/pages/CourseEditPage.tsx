import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { fetchCourseDetail, updateCourse, type CourseDetail } from "../api/courses.ts";
import { errorMessages, type LoadState } from "../components/LoadState.ts";
import { CourseForm, toFormValues } from "../components/CourseForm.tsx";
import { parseId } from "./parseId.ts";

// /courses/:id/edit ：授業の更新（今の値が入った状態で開く）
export function CourseEditPage() {
  const id = parseId(useParams().id);
  const navigate = useNavigate();
  const [loaded, setLoaded] = useState<{ id: number; state: LoadState<CourseDetail> } | null>(null);

  useEffect(() => {
    if (id === null) return; // 数でない id は API に送らない
    let ignore = false;
    fetchCourseDetail(id).then((result) => {
      if (ignore) return;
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
    <section className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">授業を更新する</h1>
      {state.status === "loading" && <p>読み込み中</p>}
      {state.status === "error" && <p className="text-red-700">{errorMessages[state.reason]}</p>}
      {state.status === "success" && (
        <CourseForm
          // 別の授業の更新に移ったら、フォームを作り直して今の値を入れ直す
          key={state.data.id}
          initialValues={toFormValues(state.data)}
          submitLabel="更新する"
          onSubmit={(input) => updateCourse(state.data.id, input)}
          onSuccess={(course) => navigate(`/courses/${course.id}`)}
        />
      )}
    </section>
  );
}
