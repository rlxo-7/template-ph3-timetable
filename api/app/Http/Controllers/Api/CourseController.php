<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CourseRequest;
use App\Http\Resources\CourseResource;
use App\Models\Course;
use Illuminate\Http\Request;

// 画面（React）に授業を JSON で返す。PH2 の画面用の App\Http\Controllers\CourseController とは別
class CourseController extends Controller
{
    // GET /api/courses（?day=1〜5 でその曜日だけ）
    public function index(Request $request)
    {
        // day は付けなくても、空でもよい（空の ?day= は null に置き換わる）。付けたら 1〜5 の整数だけ
        $validated = $request->validate([
            'day' => ['nullable', 'integer', 'between:1,5'],
        ]);

        $query = Course::query();
        if (isset($validated['day'])) {
            $query->where('day', (int) $validated['day']);
        }

        $courses = $query->orderBy('day')->orderBy('period')->orderBy('id')->get();

        return CourseResource::collection($courses);
    }

    // POST /api/courses（値の決まりは CourseRequest）
    public function store(CourseRequest $request)
    {
        $course = Course::create($request->validated());

        return (new CourseResource($course->fresh()))->response()->setStatusCode(201);
    }

    // PATCH /api/courses/{course}（送った項目だけを変える）
    public function update(CourseRequest $request, Course $course)
    {
        $course->update($request->validated());

        return new CourseResource($course->fresh());
    }

    // GET /api/courses/{course}（タグ名の配列とレビューも付ける）
    public function show(Course $course)
    {
        // レビューを書いた人もまとめて読み込む（レビューごとに取りに行くと、件数の分だけ問い合わせが増える）
        $course->load(['tags', 'reviews' => fn ($query) => $query->orderBy('id'), 'reviews.user']);

        return new CourseResource($course);
    }
}
