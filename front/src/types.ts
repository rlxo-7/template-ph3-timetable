// 画面から使う型（Course・Day など）を置く場所。
// W1 の型は w01/timetable.ts に置いたまま、ここから export し直す（w01・w02 の読み込みを変えずに済むため）
export type { Course, Day } from "./w01/timetable.ts";
