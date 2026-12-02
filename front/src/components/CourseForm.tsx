import { useRef, useState, type FormEvent } from "react";
import type { Course } from "../types.ts";
import type { CourseInput, FieldErrors, SaveResult } from "../api/courses.ts";
import { errorMessages } from "./LoadState.ts";

// 入力欄の値はどれも文字で持つ（数の欄も value は文字で届く）
export type CourseFormValues = {
  code: string;
  name: string;
  teacher: string;
  day: string;
  period: string;
  room: string;
  credits: string;
  required: boolean;
};

export const emptyCourseValues: CourseFormValues = {
  code: "", name: "", teacher: "", day: "", period: "", room: "", credits: "", required: false,
};

// 今の授業から、更新の画面の最初の値を作る
export function toFormValues(course: Course): CourseFormValues {
  return {
    code: course.code,
    name: course.name,
    teacher: course.teacher ?? "",
    day: String(course.day),
    period: String(course.period),
    room: course.room,
    credits: String(course.credits),
    required: course.required,
  };
}

// 空の文字は null に（Number("") は 0 になり「必須です」ではなく範囲のエラーになってしまうため、先に分ける）
function toNumberOrNull(value: string): number | null {
  return value.trim() === "" ? null : Number(value);
}

function toInput(values: CourseFormValues): CourseInput {
  return {
    code: values.code.trim(),
    name: values.name.trim(),
    teacher: values.teacher.trim() === "" ? null : values.teacher.trim(),
    day: toNumberOrNull(values.day),
    period: toNumberOrNull(values.period),
    room: values.room.trim(),
    credits: toNumberOrNull(values.credits),
    required: values.required,
  };
}

type CourseFormProps = {
  initialValues: CourseFormValues;
  submitLabel: string;
  onSubmit: (input: CourseInput) => Promise<SaveResult>;
  onSuccess: (course: Course) => void;
};

// 入力欄の横に出す、その項目のエラーの文
function FieldError({ messages }: { messages: string[] | undefined }) {
  if (messages === undefined || messages.length === 0) return null;
  return <p className="text-sm text-red-700">{messages.join(" ")}</p>;
}

const dayOptions = [
  { value: "1", label: "月" },
  { value: "2", label: "火" },
  { value: "3", label: "水" },
  { value: "4", label: "木" },
  { value: "5", label: "金" },
];

// 授業の登録・更新のフォーム
export function CourseForm({ initialValues, submitLabel, onSubmit, onSuccess }: CourseFormProps) {
  const [values, setValues] = useState<CourseFormValues>(initialValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failMessage, setFailMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // 続けて押されたときに2回送らないための印（状態の更新を待たずにすぐ変わる）
  const sendingRef = useRef(false);

  function update<K extends keyof CourseFormValues>(key: K, value: CourseFormValues[K]) {
    setValues({ ...values, [key]: value });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sendingRef.current) return;
    sendingRef.current = true;
    setSubmitting(true);

    const result = await onSubmit(toInput(values));

    sendingRef.current = false;
    setSubmitting(false);
    if (result.ok) {
      onSuccess(result.data);
      return;
    }
    // 送るたびにエラーを置き換える（直した項目のエラーは消える）
    if (result.reason === "validation") {
      setErrors(result.errors);
      setFailMessage(null);
    } else {
      setErrors({});
      setFailMessage(errorMessages[result.reason]);
    }
  }

  const inputClass = "rounded border border-slate-300 p-1";

  return (
    <form onSubmit={handleSubmit} className="flex max-w-md flex-col gap-3">
      <div className="flex flex-col">
        <label htmlFor="course-code">授業コード</label>
        <input id="course-code" className={inputClass} value={values.code} required pattern="[A-Z]{2,3}[0-9]{3}"
          onChange={(e) => update("code", e.target.value)} />
        <FieldError messages={errors.code} />
      </div>
      <div className="flex flex-col">
        <label htmlFor="course-name">授業名</label>
        <input id="course-name" className={inputClass} value={values.name} required maxLength={100}
          onChange={(e) => update("name", e.target.value)} />
        <FieldError messages={errors.name} />
      </div>
      <div className="flex flex-col">
        <label htmlFor="course-teacher">担当</label>
        <input id="course-teacher" className={inputClass} value={values.teacher}
          onChange={(e) => update("teacher", e.target.value)} />
        <FieldError messages={errors.teacher} />
      </div>
      <div className="flex flex-col">
        <label htmlFor="course-day">曜日</label>
        <select id="course-day" className={inputClass} value={values.day} required
          onChange={(e) => update("day", e.target.value)}>
          <option value="">選んでください</option>
          {dayOptions.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <FieldError messages={errors.day} />
      </div>
      <div className="flex flex-col">
        <label htmlFor="course-period">時限</label>
        <input id="course-period" type="number" className={inputClass} value={values.period} required min={1} max={6}
          onChange={(e) => update("period", e.target.value)} />
        <FieldError messages={errors.period} />
      </div>
      <div className="flex flex-col">
        <label htmlFor="course-room">教室</label>
        <input id="course-room" className={inputClass} value={values.room} required
          onChange={(e) => update("room", e.target.value)} />
        <FieldError messages={errors.room} />
      </div>
      <div className="flex flex-col">
        <label htmlFor="course-credits">単位</label>
        <input id="course-credits" type="number" className={inputClass} value={values.credits} required min={1} max={4}
          onChange={(e) => update("credits", e.target.value)} />
        <FieldError messages={errors.credits} />
      </div>
      <div className="flex flex-col">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={values.required} onChange={(e) => update("required", e.target.checked)} />
          必修
        </label>
        <FieldError messages={errors.required} />
      </div>
      {failMessage !== null && <p className="text-red-700">{failMessage}</p>}
      <button type="submit" disabled={submitting}
        className="self-start rounded bg-blue-600 px-3 py-1 text-white disabled:bg-slate-300">
        {submitting ? "送信中…" : submitLabel}
      </button>
    </form>
  );
}
