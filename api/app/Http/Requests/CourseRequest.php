<?php

namespace App\Http\Requests;

use App\Models\Course;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

// 授業の登録（POST）と更新（PATCH）で受け取る値の決まり
// 登録はすべての項目が必須。更新は送った項目だけを確かめる（sometimes）
class CourseRequest extends FormRequest
{
    private const DAY_LABELS = [1 => '月', 2 => '火', 3 => '水', 4 => '木', 5 => '金'];

    // 教務課の職員だけが登録・更新できる。職員かどうかは、ログイン中の人のデータベースの行（is_admin）で決める
    // （送られた値やメールアドレス・id では決めない）。authorize は値の確かめより先に動くので、
    // 学生が決まりに合わない値を送っても 422 ではなく 403 になり、使われている授業コードなどを教えずに済む
    public function authorize(): bool
    {
        return $this->user()?->is_admin === true;
    }

    // 更新のときの、今の授業（登録のときは null）
    private function currentCourse(): ?Course
    {
        $course = $this->route('course');

        return $course instanceof Course ? $course : null;
    }

    public function rules(): array
    {
        $current = $this->currentCourse();
        $required = $current === null ? 'required' : 'sometimes';

        // 教室は rooms にあるものだけ。ただし更新で教室を変えないときは問わない（rooms にない「体育館」の授業もあるため）
        $roomRules = [$required, 'string'];
        if ($current === null || $this->input('room') !== $current->room) {
            $roomRules[] = Rule::exists('rooms', 'code');
        }

        return [
            // 英大文字2〜3文字と3桁の数字。ほかの授業と重ならない（更新では自分自身を除く）
            'code' => [$required, 'string', 'regex:/^[A-Z]{2,3}[0-9]{3}$/', Rule::unique('courses', 'code')->ignore($current?->id)],
            'name' => [$required, 'string', 'max:100'],
            // 担当は空でもよい（空の文字は null に置き換わってから確かめられる）。教務課の要望で50文字まで
            'teacher' => ['nullable', 'string', 'max:50'],
            'day' => [$required, 'integer', 'between:1,5'],
            'period' => [$required, 'integer', 'between:1,6'],
            'room' => $roomRules,
            'credits' => [$required, 'integer', 'between:1,4'],
            'required' => [$required, 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'code.required' => '授業コードは必須です',
            'code.string' => '授業コードは文字で入力してください',
            'code.regex' => '授業コードは英大文字2〜3文字と3桁の数字で入力してください（例：CS101）',
            'code.unique' => 'この授業コードはほかの授業で使われています',
            'name.required' => '授業名は必須です',
            'name.string' => '授業名は文字で入力してください',
            'name.max' => '授業名は100文字までで入力してください',
            'teacher.string' => '担当は文字で入力してください',
            'teacher.max' => '担当は50文字までで入力してください',
            'day.required' => '曜日は必須です',
            'day.integer' => '曜日は1〜5で入力してください',
            'day.between' => '曜日は1〜5で入力してください',
            'period.required' => '時限は必須です',
            'period.integer' => '時限は1〜6で入力してください',
            'period.between' => '時限は1〜6で入力してください',
            'room.required' => '教室は必須です',
            'room.string' => '教室は文字で入力してください',
            'room.exists' => 'その教室はありません',
            'credits.required' => '単位は必須です',
            'credits.integer' => '単位は1〜4で入力してください',
            'credits.between' => '単位は1〜4で入力してください',
            'required.required' => '必修かどうかは必須です',
            'required.boolean' => '必修は true か false で入力してください',
        ];
    }

    // 値の決まりを通ったあとで、同じ教室・同じコマに別の授業がないかを確かめる
    public function after(): array
    {
        return [
            function (Validator $validator) {
                // 教室・曜日・時限のどれかがすでにエラーなら、重なりは調べない
                if ($validator->errors()->hasAny(['room', 'day', 'period'])) {
                    return;
                }
                $current = $this->currentCourse();
                $room = $this->input('room', $current?->room);
                $day = (int) $this->input('day', $current?->day);
                $period = (int) $this->input('period', $current?->period);

                // 更新で教室・曜日・時限を1つも変えないときは調べない
                if ($current !== null && $room === $current->room && $day === $current->day && $period === $current->period) {
                    return;
                }

                $other = Course::where('room', $room)->where('day', $day)->where('period', $period)
                    ->when($current !== null, fn ($query) => $query->where('id', '!=', $current->id))
                    ->orderBy('id')
                    ->first();
                if ($other !== null) {
                    $validator->errors()->add('room', "{$room} の".self::DAY_LABELS[$day]."{$period}にはすでに {$other->name} があります");
                }
            },
        ];
    }
}
