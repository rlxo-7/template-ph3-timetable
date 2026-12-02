import { useState } from "react";
import { Link, Outlet, useOutletContext } from "react-router";
import type { Course } from "../types.ts";

// 枠から中の画面に渡すもの
export type LayoutContext = {
  myCourses: Course[];
  setMyCourses: (courses: Course[]) => void;
};

// 中の画面から、枠の値を受け取る
export function useLayoutContext(): LayoutContext {
  return useOutletContext<LayoutContext>();
}

// すべての画面に共通の枠：ナビゲーションと、自分の時間割の状態を持つ
export function Layout() {
  // 自分の時間割は、どの画面に切り替えても消えないように枠に置く（保存はしない）
  const [myCourses, setMyCourses] = useState<Course[]>([]);

  return (
    <div className="flex flex-col gap-4 p-4">
      <nav className="flex gap-4 border-b border-slate-300 pb-2">
        <Link to="/" className="text-blue-700 underline">
          自分の時間割
        </Link>
        <Link to="/courses" className="text-blue-700 underline">
          授業の一覧
        </Link>
      </nav>
      <main>
        <Outlet context={{ myCourses, setMyCourses } satisfies LayoutContext} />
      </main>
    </div>
  );
}
