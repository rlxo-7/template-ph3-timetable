<?php

namespace Tests\Feature\Api;

use App\Models\TimetableEntry;
use App\Models\User;
use Database\Factories\CourseFactory;
use Database\Factories\TimetableEntryFactory;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

// W9：自分の時間割（申請）。だれの申請かは、ログイン中の人で決まる
class MyEntryTest extends TestCase
{
    use DatabaseTransactions;

    public function test_学生は授業を申請でき_申請中で入る(): void
    {
        $student = User::factory()->create();
        $course = CourseFactory::new()->create();

        $this->actingAs($student, 'sanctum')
            ->postJson('/api/me/entries', ['course_id' => $course->id])
            ->assertStatus(201)
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.course.id', $course->id);
        $this->assertDatabaseHas('timetable_entries', ['user_id' => $student->id, 'course_id' => $course->id, 'status' => 'pending']);
    }

    public function test_送られたuser_idは使わず_ログイン中の人の申請になる(): void
    {
        $student = User::factory()->create();
        $other = User::factory()->create();
        $course = CourseFactory::new()->create();

        $this->actingAs($student, 'sanctum')
            ->postJson('/api/me/entries', ['course_id' => $course->id, 'user_id' => $other->id])
            ->assertStatus(201);
        $this->assertDatabaseHas('timetable_entries', ['user_id' => $student->id, 'course_id' => $course->id]);
        $this->assertDatabaseMissing('timetable_entries', ['user_id' => $other->id, 'course_id' => $course->id]);
    }

    public function test_同じ授業の2回目は申請できない(): void
    {
        $student = User::factory()->create();
        $course = CourseFactory::new()->create();
        TimetableEntryFactory::new()->create(['user_id' => $student->id, 'course_id' => $course->id]);

        $this->actingAs($student, 'sanctum')
            ->postJson('/api/me/entries', ['course_id' => $course->id])
            ->assertStatus(422)->assertJsonValidationErrors(['course_id']);
        $this->assertSame(1, TimetableEntry::where('user_id', $student->id)->where('course_id', $course->id)->count());
    }

    public function test_同じ授業でも別の学生なら申請できる(): void
    {
        $course = CourseFactory::new()->create();
        TimetableEntryFactory::new()->create(['course_id' => $course->id]);
        $other = User::factory()->create();

        $this->actingAs($other, 'sanctum')
            ->postJson('/api/me/entries', ['course_id' => $course->id])
            ->assertStatus(201);
        // 201 だけでなく、別の学生の申請として行が入ったかも見る
        $this->assertDatabaseHas('timetable_entries', ['user_id' => $other->id, 'course_id' => $course->id, 'status' => 'pending']);
    }

    public function test_ない授業は申請できない(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson('/api/me/entries', ['course_id' => 99999])
            ->assertStatus(422)->assertJsonValidationErrors(['course_id']);
    }

    public function test_ログインしていない人は申請できない(): void
    {
        $course = CourseFactory::new()->create();
        $this->postJson('/api/me/entries', ['course_id' => $course->id])->assertStatus(401);
        $this->assertDatabaseMissing('timetable_entries', ['course_id' => $course->id]);
    }

    public function test_自分の申請は取り消せる(): void
    {
        $student = User::factory()->create();
        $entry = TimetableEntryFactory::new()->create(['user_id' => $student->id]);

        $this->actingAs($student, 'sanctum')->deleteJson("/api/me/entries/{$entry->id}")->assertStatus(204);
        $this->assertDatabaseMissing('timetable_entries', ['id' => $entry->id]);
    }

    public function test_他人の申請は取り消せない(): void
    {
        $entry = TimetableEntryFactory::new()->create();

        $this->actingAs(User::factory()->create(), 'sanctum')->deleteJson("/api/me/entries/{$entry->id}")->assertStatus(403);
        $this->assertDatabaseHas('timetable_entries', ['id' => $entry->id]);
    }

    public function test_自分の時間割には自分の申請だけが出る(): void
    {
        $student = User::factory()->create();
        $mine = TimetableEntryFactory::new()->create(['user_id' => $student->id]);
        TimetableEntryFactory::new()->create();

        $this->actingAs($student, 'sanctum')
            ->getJson('/api/me/entries')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $mine->id);
    }

    public function test_ログインしていない人は自分の時間割を見られない(): void
    {
        $this->getJson('/api/me/entries')->assertStatus(401);
    }
}
