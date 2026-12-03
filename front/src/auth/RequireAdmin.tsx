import type { ReactNode } from "react";
import { useAuth } from "./AuthContext.tsx";
import { RequireAuth } from "./RequireAuth.tsx";

// 教務課の職員だけが使う画面を包む。ログインしていなければ /login へ、学生なら「権限がありません」を出す
// （画面で止めるのは学生を迷わせないため。データを守るのは API の役目）
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { auth } = useAuth();
  return (
    <RequireAuth>
      {auth.status === "authenticated" && auth.user.is_admin ? (
        children
      ) : (
        <p className="text-red-700">このページを見る権限がありません</p>
      )}
    </RequireAuth>
  );
}

// ログイン中の人が職員かどうか（リンクの出し分けに使う）
export function useIsAdmin(): boolean {
  const { auth } = useAuth();
  return auth.status === "authenticated" && auth.user.is_admin;
}
