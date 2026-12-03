<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\User;
use Database\Factories\CourseFactory;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

// W8：授業の登録・更新の決まり（職員が送ったとき）
class CourseValidationTest extends TestCase
{
    use DatabaseTransactions;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::factory()->admin()->create();
    }

    // 決まりに合う授業（J302 の金6 は初期データのどの授業とも重ならない）
    private function validCourse(array $overrides = []): array
    {
        return array_merge([
            'code' => 'ZZ101',
            'name' => 'テストの授業',
            'teacher' => '山田 太郎',
            'day' => 5,
            'period' => 6,
            'room' => 'J302',
            'credits' => 2,
            'required' => false,
        ], $overrides);
    }

    private function store(array $body)
    {
        return $this->actingAs($this->admin, 'sanctum')->postJson('/api/courses', $body);
    }

    public function test_決まりに合う授業は登録でき、9つの列が返る(): void
    {
        $this->store($this->validCourse())
            ->assertStatus(201)
            ->assertJsonPath('data.code', 'ZZ101')
            ->assertJsonPath('data.required', false)
            ->assertJsonMissingPath('data.capacity');
        $this->assertDatabaseHas('courses', ['code' => 'ZZ101', 'room' => 'J302']);
    }

    public function test_必須の項目がないと登録できない(): void
    {
        $this->store([])->assertStatus(422)
            ->assertJsonValidationErrors(['code', 'name', 'day', 'period', 'room', 'credits', 'required']);
        $this->assertSame(30, Course::count());
    }

    public function test_授業名は100文字まで登録できる(): void
    {
        $this->store($this->validCourse(['name' => str_repeat('あ', 100)]))->assertStatus(201);
    }

    public function test_授業名が101文字だと登録できない(): void
    {
        $this->store($this->validCourse(['name' => str_repeat('あ', 101)]))
            ->assertStatus(422)->assertJsonValidationErrors(['name' => '100文字まで']);
        $this->assertDatabaseMissing('courses', ['code' => 'ZZ101']);
    }

    public function test_曜日・時限・単位は範囲の両端なら登録できる(): void
    {
        $this->store($this->validCourse(['code' => 'ZZ102', 'day' => 1, 'period' => 6, 'credits' => 1]))->assertStatus(201);
        $this->store($this->validCourse(['code' => 'ZZ103', 'day' => 5, 'period' => 1, 'room' => 'J302', 'credits' => 4]))->assertStatus(201);
    }

    public function test_曜日・時限・単位が範囲の外だと登録できない(): void
    {
        foreach ([['day', 0], ['day', 6], ['period', 0], ['period', 7], ['credits', 0], ['credits', 5]] as [$key, $value]) {
            $this->store($this->validCourse([$key => $value]))
                ->assertStatus(422)->assertJsonValidationErrors([$key]);
        }
        $this->assertDatabaseMissing('courses', ['code' => 'ZZ101']);
    }

    public function test_数でない曜日や小数の単位は登録できない(): void
    {
        $this->store($this->validCourse(['day' => 'abc']))->assertStatus(422)->assertJsonValidationErrors(['day']);
        $this->store($this->validCourse(['credits' => 1.5]))->assertStatus(422)->assertJsonValidationErrors(['credits']);
    }

    public function test_授業コードの形に合わないと登録できない(): void
    {
        foreach (['cs101', 'C101', 'CSAB101', 'CS1010', ''] as $code) {
            $this->store($this->validCourse(['code' => $code]))->assertStatus(422)->assertJsonValidationErrors(['code']);
        }
    }

    public function test_使われている授業コードは登録できない(): void
    {
        $this->store($this->validCourse(['code' => 'CS101']))
            ->assertStatus(422)->assertJsonValidationErrors(['code' => 'ほかの授業で使われています']);
        $this->assertSame(1, Course::where('code', 'CS101')->count());
    }

    public function test_必修が真偽値でないと登録できない(): void
    {
        $this->store($this->validCourse(['required' => 'yes']))->assertStatus(422)->assertJsonValidationErrors(['required']);
    }

    public function test_担当は空でも登録でき_nullになる(): void
    {
        $this->store($this->validCourse(['teacher' => '']))->assertStatus(201)->assertJsonPath('data.teacher', null);
    }

    public function test_担当は50文字まで登録でき_51文字は登録できない(): void
    {
        $this->store($this->validCourse(['code' => 'ZZ104', 'teacher' => str_repeat('a', 50)]))->assertStatus(201);
        $this->store($this->validCourse(['code' => 'ZZ105', 'period' => 5, 'teacher' => str_repeat('a', 51)]))
            ->assertStatus(422)->assertJsonValidationErrors(['teacher' => '50文字まで']);
    }

    public function test_ない教室には登録できない(): void
    {
        $this->store($this->validCourse(['room' => 'Z999']))->assertStatus(422)->assertJsonValidationErrors(['room']);
    }

    public function test_同じ教室・同じコマには登録できない(): void
    {
        // 初期データの CS101 は月1・J201
        $this->store($this->validCourse(['day' => 1, 'period' => 1, 'room' => 'J201']))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['room' => 'J201 の月1にはすでに プログラミング入門 があります']);
        $this->assertDatabaseMissing('courses', ['code' => 'ZZ101']);
    }

    public function test_同じ教室でも別のコマなら登録できる(): void
    {
        $this->store($this->validCourse(['day' => 1, 'period' => 6, 'room' => 'J201']))->assertStatus(201);
    }

    public function test_更新では自分自身を重なりとみなさない(): void
    {
        $course = Course::where('code', 'CS101')->first();
        $this->actingAs($this->admin, 'sanctum')
            ->patchJson("/api/courses/{$course->id}", [
                'code' => 'CS101', 'name' => $course->name, 'teacher' => $course->teacher, 'day' => 1, 'period' => 1,
                'room' => 'J201', 'credits' => $course->credits, 'required' => $course->required,
            ])
            ->assertStatus(200);
    }

    public function test_更新で別の授業と同じ教室・同じコマには移せない(): void
    {
        $course = CourseFactory::new()->create(['day' => 5, 'period' => 6, 'room' => 'J302']);
        $this->actingAs($this->admin, 'sanctum')
            ->patchJson("/api/courses/{$course->id}", ['day' => 1, 'period' => 1, 'room' => 'J201'])
            ->assertStatus(422)->assertJsonValidationErrors(['room']);
        $this->assertDatabaseHas('courses', ['id' => $course->id, 'day' => 5, 'period' => 6, 'room' => 'J302']);
    }

    public function test_更新では送った項目だけが変わる(): void
    {
        $course = CourseFactory::new()->create(['day' => 5, 'period' => 6, 'room' => 'J302', 'credits' => 2]);
        $this->actingAs($this->admin, 'sanctum')
            ->patchJson("/api/courses/{$course->id}", ['credits' => 3])
            ->assertStatus(200)->assertJsonPath('data.credits', 3);
        $this->assertDatabaseHas('courses', ['id' => $course->id, 'credits' => 3, 'name' => $course->name, 'room' => 'J302']);
    }

    public function test_更新でも決まりに合わない値には変えられない(): void
    {
        $course = CourseFactory::new()->create(['day' => 5, 'period' => 6, 'room' => 'J302', 'credits' => 2]);
        $this->actingAs($this->admin, 'sanctum')
            ->patchJson("/api/courses/{$course->id}", ['credits' => 5])
            ->assertStatus(422)->assertJsonValidationErrors(['credits']);
        $this->assertDatabaseHas('courses', ['id' => $course->id, 'credits' => 2]);
    }

    public function test_ない授業は更新できない(): void
    {
        $this->actingAs($this->admin, 'sanctum')->patchJson('/api/courses/99999', ['credits' => 3])->assertStatus(404);
    }
}
