<?php

use App\Http\Controllers\Api\CourseController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// ここに書いたルートは、URL の頭に /api が付く（/user なら /api/user）。
// W5 から、画面（React）に JSON を返すルートをここに足していく。

// php artisan install:api が入れたルート。ログインの仕組み（Sanctum）と一緒に W9 で使う。今週は触らない
Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// W5：授業の一覧と1件。{course} が数字でなければルートに合わず 404 になる
Route::get('/courses', [CourseController::class, 'index']);
Route::get('/courses/{course}', [CourseController::class, 'show'])->whereNumber('course');

// W8：授業の登録と更新（W10 で教務課の人だけに絞る）
Route::post('/courses', [CourseController::class, 'store']);
Route::patch('/courses/{course}', [CourseController::class, 'update'])->whereNumber('course');
