import { useNavigate } from "react-router";
import { createCourse } from "../api/courses.ts";
import { CourseForm, emptyCourseValues } from "../components/CourseForm.tsx";

// /courses/new ：授業の登録
export function CourseNewPage() {
  const navigate = useNavigate();

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">授業を登録する</h1>
      <CourseForm
        initialValues={emptyCourseValues}
        submitLabel="登録する"
        onSubmit={createCourse}
        onSuccess={(course) => navigate(`/courses/${course.id}`)}
      />
    </section>
  );
}
