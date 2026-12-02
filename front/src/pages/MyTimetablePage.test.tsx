import { screen, waitFor } from "@testing-library/react";
import { expect, it } from "vitest";
import { cs101, renderAt, student, stubFetch } from "../test/helpers.tsx";

it("ログインしていないときに自分の時間割を開くと、ログインの画面へ移る", async () => {
  stubFetch({
    "GET /api/user": async () => Response.json({ message: "Unauthenticated." }, { status: 401 }),
    "GET /api/courses": async () => Response.json({ data: [cs101] }),
  });
  const router = renderAt("/");
  await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
  expect(await screen.findByLabelText("メールアドレス")).toBeInTheDocument();
  // 自分の時間割は描かれない
  expect(screen.queryByText(/合計/)).toBeNull();
});

it("ログインしていれば、自分の時間割を出す", async () => {
  stubFetch({
    "GET /api/user": async () => Response.json(student),
    "GET /api/courses": async () => Response.json({ data: [cs101] }),
    "GET /api/me/entries": async () => Response.json({ data: [{ id: 5, status: "pending", course: cs101 }] }),
  });
  const router = renderAt("/");
  expect(await screen.findByText("合計 2 単位")).toBeInTheDocument();
  expect(screen.getByText("申請中")).toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/");
});
