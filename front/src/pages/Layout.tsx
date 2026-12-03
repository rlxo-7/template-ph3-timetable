import { useState } from "react";
import { Link, Outlet } from "react-router";
import { AuthProvider, useAuth } from "../auth/AuthContext.tsx";

// ヘッダー：ナビゲーションと、ログイン中の人の名前・ログアウト
function Header() {
  const { auth, signOut } = useAuth();
  const [logoutFailed, setLogoutFailed] = useState(false);

  async function handleLogout() {
    const ok = await signOut();
    setLogoutFailed(!ok); // 失敗したらログインしたままにして、知らせる
  }

  return (
    <header className="flex flex-wrap items-center gap-4 border-b border-slate-300 pb-2">
      <nav className="flex gap-4">
        <Link to="/" className="text-blue-700 underline">自分の時間割</Link>
        <Link to="/courses" className="text-blue-700 underline">授業の一覧</Link>
      </nav>
      <div className="ml-auto flex items-center gap-2 text-sm">
        {auth.status === "authenticated" && (
          <>
            <span>{auth.user.name} さん</span>
            <button type="button" onClick={handleLogout} className="rounded border border-slate-300 px-2">
              ログアウト
            </button>
          </>
        )}
        {auth.status === "guest" && <Link to="/login" className="text-blue-700 underline">ログイン</Link>}
        {logoutFailed && <span className="text-red-700">ログアウトできませんでした</span>}
      </div>
    </header>
  );
}

// すべての画面に共通の枠。ログイン状態は AuthProvider が持つ
export function Layout() {
  return (
    <AuthProvider>
      <div className="flex flex-col gap-4 p-4">
        <Header />
        <main>
          <Outlet />
        </main>
      </div>
    </AuthProvider>
  );
}
