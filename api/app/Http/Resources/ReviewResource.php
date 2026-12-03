<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// API で返すレビュー1件の形。書いた人は名前だけを返す（メールアドレスなどは出さない）
class ReviewResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'body' => $this->body,
            'author' => $this->user->name,
            'created_at' => $this->created_at,
        ];
    }
}
