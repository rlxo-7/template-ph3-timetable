import { useEffect, useState } from "react";
import type { Course } from "../types.ts";
import { fetchCourses } from "../api/courses.ts";
import type { LoadState } from "../components/LoadState.ts";

// 画面を開いたときに1回、授業の一覧を取りに行く
export function useCourses(): LoadState<Course[]> {
  const [state, setState] = useState<LoadState<Course[]>>({ status: "loading" });

  useEffect(() => {
    let ignore = false;
    fetchCourses().then((result) => {
      if (ignore) return;
      setState(result.ok ? { status: "success", data: result.data } : { status: "error", reason: result.reason });
    });
    return () => {
      ignore = true;
    };
  }, []);

  return state;
}
