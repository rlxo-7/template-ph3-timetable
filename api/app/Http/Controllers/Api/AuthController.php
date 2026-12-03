<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

// 画面（React）からのログイン・ログアウト。ログイン中かどうかはセッションの Cookie で決まる（Sanctum の SPA 認証）
class AuthController extends Controller
{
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

        if (! Auth::guard('web')->attempt($credentials)) {
            // どちらが違うかは教えない
            throw ValidationException::withMessages(['email' => 'メールアドレスかパスワードが違います']);
        }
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

    // 画面に返すのは id・name・email だけ（is_admin やパスワードは出さない）
    private function userJson($user): array
    {
        return ['id' => $user->id, 'name' => $user->name, 'email' => $user->email];
    }
}
