<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

// 画面（React）からのログイン・ログアウト。ログイン中かどうかはセッションの Cookie で決まる（Sanctum の SPA 認証）
class AuthController extends Controller
{
    // ログインの失敗を数える回数と、止める秒数
    private const MAX_FAILURES = 5;

    private const DECAY_SECONDS = 60;

    // POST /api/login
    public function login(Request $request)
    {
        $credentials = $request->validate(
            ['email' => ['required', 'email'], 'password' => ['required', 'string']],
            [
                'email.required' => 'メールアドレスを入力してください',
                'email.email' => 'メールアドレスの形式で入力してください',
                'password.required' => 'パスワードを入力してください',
            ]
        );

        // 失敗はメールアドレスと IP の組みで数える。続けて失敗したら、正しいパスワードでもしばらく 429
        $key = 'login:'.Str::lower($credentials['email']).'|'.$request->ip();
        if (RateLimiter::tooManyAttempts($key, self::MAX_FAILURES)) {
            $seconds = RateLimiter::availableIn($key);

            return response()->json(
                ['message' => "ログインの失敗が続いたため、{$seconds}秒ほど待ってからもう一度試してください"],
                429,
                ['Retry-After' => $seconds]
            );
        }

        if (! Auth::guard('web')->attempt($credentials)) {
            RateLimiter::hit($key, self::DECAY_SECONDS);
            // どちらが違うかは教えない
            throw ValidationException::withMessages(['email' => 'メールアドレスかパスワードが違います']);
        }
        // 成功したら数え直す
        RateLimiter::clear($key);
        // ログインの前後でセッションの id を変える（セッション固定攻撃を防ぐ）
        $request->session()->regenerate();

        return response()->json($this->userJson($request->user()));
    }

    // POST /api/logout
    public function logout(Request $request)
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }

    // GET /api/user
    public function user(Request $request)
    {
        return response()->json($this->userJson($request->user()));
    }

    // 画面に返すのは id・name・email と、職員かどうか（パスワードなどは出さない）
    private function userJson($user): array
    {
        return ['id' => $user->id, 'name' => $user->name, 'email' => $user->email, 'is_admin' => (bool) $user->is_admin];
    }
}
