<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// API で返す授業の形。画面（W1 の Course 型）が使う9つの列だけを返す
// （capacity など、テーブルに増えた列が勝手に外へ出ないようにする）
class CourseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'name' => $this->name,
            'teacher' => $this->teacher,
            'day' => $this->day,
            'period' => $this->period,
            'room' => $this->room,
            'credits' => $this->credits,
            'required' => (bool) $this->required,
            // タグは読み込んだとき（1件の API）だけ、名前の配列で付ける
            'tags' => $this->whenLoaded('tags', fn () => $this->tags->pluck('name')),
            // レビューも読み込んだとき（1件の API）だけ付ける
            'reviews' => ReviewResource::collection($this->whenLoaded('reviews')),
        ];
    }
}
