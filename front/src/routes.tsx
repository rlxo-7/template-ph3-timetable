// ルートの表：URL ごとに、どの画面を出すか
import { createBrowserRouter, type RouteObject } from "react-router";
import { Layout } from "./pages/Layout.tsx";
import { MyTimetablePage } from "./pages/MyTimetablePage.tsx";
import { CoursesPage } from "./pages/CoursesPage.tsx";
import { CourseDetailPage } from "./pages/CourseDetailPage.tsx";
import { NotFoundPage } from "./pages/NotFoundPage.tsx";
import { CourseNewPage } from "./pages/CourseNewPage.tsx";
import { CourseEditPage } from "./pages/CourseEditPage.tsx";
import { LoginPage } from "./pages/LoginPage.tsx";
import { RequireAuth } from "./auth/RequireAuth.tsx";
import { RequireAdmin } from "./auth/RequireAdmin.tsx";

export const routes: RouteObject[] = [
  {
    // 共通の枠（ヘッダーとログイン状態）
    path: "/",
    element: <Layout />,
    children: [
      // ログインが要る画面（登録と更新は職員だけ）
      { index: true, element: <RequireAuth><MyTimetablePage /></RequireAuth> },
      { path: "courses/new", element: <RequireAdmin><CourseNewPage /></RequireAdmin> },
      { path: "courses/:id/edit", element: <RequireAdmin><CourseEditPage /></RequireAdmin> },
      // ログインなしで見られる画面
      { path: "login", element: <LoginPage /> },
      { path: "courses", element: <CoursesPage /> },
      { path: "courses/:id", element: <CourseDetailPage /> },
      // どのルートにも当たらない URL
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
