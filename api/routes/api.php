<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CourseController;
use App\Http\Controllers\Api\MyEntryController;
use Illuminate\Support\Facades\Route;

// ここに書いたルートは、URL の頭に /api が付く（/user なら /api/user）。
// W5 から、画面（React）に JSON を返すルートをここに足していく。

// W5：授業の一覧と1件。{course} が数字でなければルートに合わず 404 になる（ログインなしで見られる）
Route::get('/courses', [CourseController::class, 'index']);
Route::get('/courses/{course}', [CourseController::class, 'show'])->whereNumber('course');

// W9：ログイン（ログインなしで送れる。CSRF トークンは要る）
Route::post('/login', [AuthController::class, 'login']);

// ここから下は、ログインしていないと 401
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    // ログイン中の人（id・name・email だけ）
    Route::get('/user', [AuthController::class, 'user']);

    // W9：自分の時間割（申請）
    Route::get('/me/entries', [MyEntryController::class, 'index']);
    Route::post('/me/entries', [MyEntryController::class, 'store']);
    Route::delete('/me/entries/{entry}', [MyEntryController::class, 'destroy'])->whereNumber('entry');

    // W8：授業の登録と更新（W10 で教務課の人だけに絞る）
    Route::post('/courses', [CourseController::class, 'store']);
    Route::patch('/courses/{course}', [CourseController::class, 'update'])->whereNumber('course');
});
