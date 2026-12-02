import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { useAuth } from "./AuthContext.tsx";

// ログインが要る画面を包む。確かめ中は中身を描かない。ログインしていなければ /login へ移し、元の URL を渡す
export function RequireAuth({ children }: { children: ReactNode }) {
  const { auth } = useAuth();
  const location = useLocation();

  if (auth.status === "checking") return <p>読み込み中</p>;
  if (auth.status === "guest") {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return children;
}
