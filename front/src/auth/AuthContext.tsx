import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { fetchUser, logout, type User } from "../api/auth.ts";
import { setUnauthorizedHandler } from "../api/client.ts";

// ログイン状態：確かめ中（GET /api/user の返事待ち）・ログインしていない・ログイン中
export type AuthState =
  | { status: "checking" }
  | { status: "guest" }
  | { status: "authenticated"; user: User };

type AuthContextValue = {
  auth: AuthState;
  signIn: (user: User) => void;
  // ログアウトに成功したら true。失敗したら（500 など）ログインしたままにする
  signOut: () => Promise<boolean>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<AuthState>({ status: "checking" });

  useEffect(() => {
    // どこかの API が 401 を返したら、ログインしていない状態にする（別のタブでログアウトしたときなど）
    setUnauthorizedHandler(() => setAuth({ status: "guest" }));
    let ignore = false;
    fetchUser().then((result) => {
      if (ignore) return;
      setAuth(result.ok ? { status: "authenticated", user: result.user } : { status: "guest" });
    });
    return () => {
      ignore = true;
      setUnauthorizedHandler(null);
    };
  }, []);

  async function signOut(): Promise<boolean> {
    const ok = await logout();
    if (ok) setAuth({ status: "guest" });
    return ok;
  }

  return (
    <AuthContext value={{ auth, signIn: (user) => setAuth({ status: "authenticated", user }), signOut }}>
      {children}
    </AuthContext>
  );
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (value === null) throw new Error("useAuth は AuthProvider の中で使う");
  return value;
}
