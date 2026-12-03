<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\EntryResource;
use App\Models\TimetableEntry;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

// ログイン中の学生の時間割（申請）。だれの申請かは、送られた値ではなくログイン中のユーザーで決める
class MyEntryController extends Controller
{
    // GET /api/me/entries
    public function index(Request $request)
    {
        $entries = $request->user()->entries()->with('course')->orderBy('id')->get();

        return EntryResource::collection($entries);
    }

    // POST /api/me/entries（送られた user_id は使わない）
    public function store(Request $request)
    {
        $user = $request->user();
        $validated = $request->validate(
            [
                'course_id' => [
                    'required', 'integer',
                    Rule::exists('courses', 'id'),
                    // 同じ授業の2回目は、データベースの UNIQUE 制約に届く前にここで断る
                    Rule::unique('timetable_entries', 'course_id')->where('user_id', $user->id),
                ],
            ],
            [
                'course_id.required' => '授業を選んでください',
                'course_id.integer' => '授業を選んでください',
                'course_id.exists' => 'その授業はありません',
                'course_id.unique' => 'この授業はすでに申請しています',
            ]
        );

        // 申請は「申請中」（status の既定値 pending）で入る
        $entry = $user->entries()->create(['course_id' => $validated['course_id']]);
        $entry->refresh()->load('course');

        return (new EntryResource($entry))->response()->setStatusCode(201);
    }

    // DELETE /api/me/entries/{entry}（自分の申請だけ取り消せる）
    public function destroy(Request $request, TimetableEntry $entry)
    {
        if ($entry->user_id !== $request->user()->id) {
            abort(403, '自分の申請ではありません');
        }
        $entry->delete();

        return response()->noContent();
    }
}
