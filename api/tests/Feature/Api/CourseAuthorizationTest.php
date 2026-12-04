<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Database\Factories\CourseFactory;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

// W10：授業の登録・更新をだれに許すか。止まる人（学生・ログインなし）と通る人（職員）を同じ操作で並べる
class CourseAuthorizationTest extends TestCase
{
    use DatabaseTransactions;

    private array $course = [
        'code' => 'ZZ201', 'name' => '認可の確認', 'teacher' => null, 'day' => 5, 'period' => 6,
        'room' => 'J302', 'credits' => 2, 'required' => false,
    ];

    public function test_学生は授業を登録できない(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson('/api/courses', $this->course)
            ->assertStatus(403);
        $this->assertDatabaseMissing('courses', ['code' => 'ZZ201']);
    }

    public function test_学生は決まりに合わない値を送っても422ではなく403になる(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson('/api/courses', ['code' => 'CS101', 'day' => 9])
            ->assertStatus(403)
            ->assertJsonMissingPath('errors');
    }

    public function test_職員は授業を登録できる(): void
    {
        $this->actingAs(User::factory()->admin()->create(), 'sanctum')
            ->postJson('/api/courses', $this->course)
            ->assertStatus(201);
        $this->assertDatabaseHas('courses', ['code' => 'ZZ201']);
    }

    public function test_ログインしていない人は授業を登録できない(): void
    {
        $this->postJson('/api/courses', $this->course)->assertStatus(401);
        $this->assertDatabaseMissing('courses', ['code' => 'ZZ201']);
    }

    public function test_学生は授業を更新できない(): void
    {
        $course = CourseFactory::new()->create(['credits' => 2]);
        $this->actingAs(User::factory()->create(), 'sanctum')
            ->patchJson("/api/courses/{$course->id}", ['credits' => 4])
            ->assertStatus(403);
        $this->assertDatabaseHas('courses', ['id' => $course->id, 'credits' => 2]);
    }

    public function test_学生は決まりに合わない値で更新しても422ではなく403になる(): void
    {
        $course = CourseFactory::new()->create(['credits' => 2]);
        $this->actingAs(User::factory()->create(), 'sanctum')
            ->patchJson("/api/courses/{$course->id}", ['code' => 'CS101', 'credits' => 0])
            ->assertStatus(403)
            ->assertJsonMissingPath('errors');
        $this->assertDatabaseHas('courses', ['id' => $course->id, 'credits' => 2]);
    }

    public function test_職員は授業を更新できる(): void
    {
        $course = CourseFactory::new()->create(['credits' => 2]);
        $this->actingAs(User::factory()->admin()->create(), 'sanctum')
            ->patchJson("/api/courses/{$course->id}", ['credits' => 4])
            ->assertStatus(200);
        $this->assertDatabaseHas('courses', ['id' => $course->id, 'credits' => 4]);
    }

    public function test_ログインしていない人は授業を更新できない(): void
    {
        $course = CourseFactory::new()->create(['credits' => 2]);
        $this->patchJson("/api/courses/{$course->id}", ['credits' => 4])->assertStatus(401);
        $this->assertDatabaseHas('courses', ['id' => $course->id, 'credits' => 2]);
    }

    public function test_api_userは職員かどうかを返す(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum')->getJson('/api/user')->assertJsonPath('is_admin', false);
        $this->actingAs(User::factory()->admin()->create(), 'sanctum')->getJson('/api/user')->assertJsonPath('is_admin', true);
    }
}
