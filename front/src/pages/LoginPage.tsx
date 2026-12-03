import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { login } from "../api/auth.ts";
import type { FieldErrors } from "../api/client.ts";
import { useAuth } from "../auth/AuthContext.tsx";
import { errorMessages } from "../components/LoadState.ts";

// /login に移る前の URL（location.state.from）。無ければ /
function fromOf(state: unknown): string {
  if (typeof state === "object" && state !== null && "from" in state && typeof state.from === "string") {
    return state.from;
  }
  return "/";
}

function FieldError({ messages }: { messages: string[] | undefined }) {
  if (messages === undefined || messages.length === 0) return null;
  return <p className="text-sm text-red-700">{messages.join(" ")}</p>;
}

// /login ：ログイン
export function LoginPage() {
  const { auth, signIn } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const from = fromOf(location.state);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failMessage, setFailMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // ログインしているかを確かめている間はフォームを出さない
  // （確かめの古い応答（401）がログインのあとに届いて、ログアウトの状態に戻されるのを防ぐ）
  if (auth.status === "checking") return <p>読み込み中</p>;

  // すでにログインしていれば、元の画面へ
  if (auth.status === "authenticated" && !submitting) return <Navigate to={from} replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    const result = await login(email, password);
    setSubmitting(false);
    if (result.ok) {
      signIn(result.user);
      navigate(from, { replace: true });
      return;
    }
    if (result.reason === "validation") {
      setErrors(result.errors);
      setFailMessage(null);
    } else {
      setErrors({});
      setFailMessage(result.reason === "unauthorized" ? "ログインできませんでした" : errorMessages[result.reason]);
    }
  }

  const inputClass = "rounded border border-slate-300 p-1";
  return (
    <section className="flex max-w-sm flex-col gap-4">
      <h1 className="text-xl font-bold">ログイン</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="flex flex-col">
          <label htmlFor="login-email">メールアドレス</label>
          <input id="login-email" type="email" autoComplete="username" className={inputClass} value={email} required
            onChange={(e) => setEmail(e.target.value)} />
          <FieldError messages={errors.email} />
        </div>
        <div className="flex flex-col">
          <label htmlFor="login-password">パスワード</label>
          <input id="login-password" type="password" autoComplete="current-password" className={inputClass}
            value={password} required onChange={(e) => setPassword(e.target.value)} />
          <FieldError messages={errors.password} />
        </div>
        {failMessage !== null && <p className="text-red-700">{failMessage}</p>}
        <button type="submit" disabled={submitting}
          className="self-start rounded bg-blue-600 px-3 py-1 text-white disabled:bg-slate-300">
          ログイン
        </button>
      </form>
    </section>
  );
}
