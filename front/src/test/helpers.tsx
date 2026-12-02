// 画面のテストで使う道具：偽の fetch と、ルートの表をそのまま使った描画
import { render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { vi } from "vitest";
import { routes } from "../routes.tsx";
import type { Course } from "../types.ts";

export const cs101: Course = {
  id: 1, code: "CS101", name: "プログラミング入門", teacher: "前田 光",
  day: 1, period: 1, room: "J201", credits: 2, required: true,
};

export const student = { id: 2, name: "青木 さくら", email: "student1@example.com", is_admin: false };
export const admin = { id: 1, name: "教務課", email: "admin@example.com", is_admin: true };

type Handler = (url: string, init: RequestInit | undefined) => Promise<Response>;

// URL ごとに返す応答を決めた偽の fetch に差し替える。決めていない URL は 404
export function stubFetch(handlers: Record<string, Handler>) {
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const method = init?.method ?? "GET";
    const handler = handlers[`${method} ${url}`];
    return handler ? handler(url, init) : Response.json({ message: "Not Found" }, { status: 404 });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

// ルートの表をそのまま使い、path の画面を描く（Layout・AuthProvider の中で描かれる）
export function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}
