import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { admin, renderAt, stubFetch } from "../test/helpers.tsx";

// 入力欄のまとまり（ラベル・入力欄・エラーの文を包む要素）を、ラベルの文字から探す
function fieldGroup(label: string): HTMLElement {
  const group = screen.getByLabelText(label).parentElement;
  if (group === null) throw new Error(`${label} のまとまりがない`);
  return group;
}

async function fillValidCourse(user: ReturnType<typeof userEvent.setup>, code: string) {
  // ログイン状態の確かめが終わり、フォームが出るのを待つ
  await screen.findByLabelText("授業コード");
  await user.type(screen.getByLabelText("授業コード"), code);
  await user.type(screen.getByLabelText("授業名"), "重なりの確認");
  await user.selectOptions(screen.getByLabelText("曜日"), "1");
  await user.type(screen.getByLabelText("時限"), "1");
  await user.type(screen.getByLabelText("教室"), "J201");
  await user.type(screen.getByLabelText("単位"), "2");
}

it("422 が返ったら、エラーの文をその項目の入力欄の近くに出す", async () => {
  stubFetch({
    "GET /api/user": async () => Response.json(admin),
    "POST /api/courses": async () =>
      Response.json(
        {
          message: "x",
          errors: {
            code: ["この授業コードはほかの授業で使われています"],
            room: ["J201 の月1にはすでに プログラミング入門 があります"],
          },
        },
        { status: 422 },
      ),
  });
  const user = userEvent.setup();
  renderAt("/courses/new");
  await fillValidCourse(user, "CS101");
  await user.click(screen.getByRole("button", { name: "登録する" }));

  expect(await within(fieldGroup("授業コード")).findByText("この授業コードはほかの授業で使われています")).toBeInTheDocument();
  expect(within(fieldGroup("教室")).getByText("J201 の月1にはすでに プログラミング入門 があります")).toBeInTheDocument();
  // ほかの項目の近くには出ない
  expect(within(fieldGroup("授業名")).queryByText(/すでに/)).toBeNull();
});

it("直して送り直すと、直した項目のエラーは消え、残る項目のエラーだけが出る", async () => {
  let calls = 0;
  stubFetch({
    "GET /api/user": async () => Response.json(admin),
    "POST /api/courses": async () => {
      calls += 1;
      const errors: Record<string, string[]> = { room: ["J201 の月1にはすでに プログラミング入門 があります"] };
      if (calls === 1) errors.code = ["この授業コードはほかの授業で使われています"];
      return Response.json({ message: "x", errors }, { status: 422 });
    },
  });
  const user = userEvent.setup();
  renderAt("/courses/new");
  await fillValidCourse(user, "CS101");
  await user.click(screen.getByRole("button", { name: "登録する" }));
  await screen.findByText("この授業コードはほかの授業で使われています");

  await user.clear(screen.getByLabelText("授業コード"));
  await user.type(screen.getByLabelText("授業コード"), "ZZ101");
  await user.click(screen.getByRole("button", { name: "登録する" }));

  expect(await within(fieldGroup("教室")).findByText("J201 の月1にはすでに プログラミング入門 があります")).toBeInTheDocument();
  expect(screen.queryByText("この授業コードはほかの授業で使われています")).toBeNull();
});

it("学生が登録の画面を開くと、権限がないと出してフォームを出さない", async () => {
  stubFetch({ "GET /api/user": async () => Response.json({ ...admin, is_admin: false }) });
  renderAt("/courses/new");
  expect(await screen.findByText("このページを見る権限がありません")).toBeInTheDocument();
  expect(screen.queryByLabelText("授業コード")).toBeNull();
});
