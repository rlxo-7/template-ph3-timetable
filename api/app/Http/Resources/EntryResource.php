<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// 自分の時間割の申請1件：申請の id・状態・授業（W5 の一覧と同じ形）
class EntryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status,
            'course' => new CourseResource($this->course),
        ];
    }
}
