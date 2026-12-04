import { screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { cs101, renderAt, stubFetch } from "../test/helpers.tsx";

const guest = async () => Response.json({ message: "Unauthenticated." }, { status: 401 });

it("届くまでは読み込み中、届いたら授業を出す", async () => {
  let deliver: (response: Response) => void = () => {};
  stubFetch({
    "GET /api/user": guest,
    "GET /api/courses": () => new Promise<Response>((resolve) => { deliver = resolve; }),
  });
  renderAt("/courses");
  expect(await screen.findByText("読み込み中")).toBeInTheDocument();
  expect(screen.queryByText("プログラミング入門")).toBeNull();

  deliver(Response.json({ data: [cs101] }));
  expect(await screen.findByText("プログラミング入門")).toBeInTheDocument();
  expect(screen.queryByText("読み込み中")).toBeNull();
});

it("500 が返ったら、API の失敗の文を出す", async () => {
  stubFetch({
    "GET /api/user": guest,
    "GET /api/courses": async () => new Response(null, { status: 500 }),
  });
  renderAt("/courses");
  expect(await screen.findByText("授業を読み込めませんでした")).toBeInTheDocument();
});

it("通信できなければ、通信の失敗の文を出す", async () => {
  stubFetch({
    "GET /api/user": guest,
    "GET /api/courses": async () => {
      throw new TypeError("fetch failed");
    },
  });
  renderAt("/courses");
  expect(await screen.findByText("通信できませんでした")).toBeInTheDocument();
});

it("形の合わない授業が届いたら、データの不備の文を出す", async () => {
  stubFetch({
    "GET /api/user": guest,
    "GET /api/courses": async () => Response.json({ data: [{ ...cs101, period: "1" }] }),
  });
  renderAt("/courses");
  expect(await screen.findByText("授業のデータに不備があります")).toBeInTheDocument();
});

it("0件なら、授業はまだないと出す", async () => {
  stubFetch({
    "GET /api/user": guest,
    "GET /api/courses": async () => Response.json({ data: [] }),
  });
  renderAt("/courses");
  expect(await screen.findByText("授業はまだありません")).toBeInTheDocument();
});
