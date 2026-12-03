// ルートの表：URL ごとに、どの画面を出すか
import { createBrowserRouter, type RouteObject } from "react-router";
import { Layout } from "./pages/Layout.tsx";
import { MyTimetablePage } from "./pages/MyTimetablePage.tsx";
import { CoursesPage } from "./pages/CoursesPage.tsx";
import { CourseDetailPage } from "./pages/CourseDetailPage.tsx";
import { NotFoundPage } from "./pages/NotFoundPage.tsx";
import { CourseNewPage } from "./pages/CourseNewPage.tsx";
import { CourseEditPage } from "./pages/CourseEditPage.tsx";

export const routes: RouteObject[] = [
  {
    // 共通の枠。中の画面を切り替えても、枠の状態（自分の時間割）は残る
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <MyTimetablePage /> },
      { path: "courses", element: <CoursesPage /> },
      { path: "courses/new", element: <CourseNewPage /> },
      { path: "courses/:id", element: <CourseDetailPage /> },
      { path: "courses/:id/edit", element: <CourseEditPage /> },
      // どのルートにも当たらない URL
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
