// 読み込みの状態：届くまで・失敗・届いた、の3つ（0件は「届いた」の中で配列が空のとき）
export type LoadState<T> =
  | { status: "loading" }
  | { status: "error"; reason: "network" | "server" | "invalid" }
  | { status: "success"; data: T };

// 失敗の理由ごとに、画面に出す文言
export const errorMessages = {
  network: "通信できませんでした",
  server: "授業を読み込めませんでした",
  invalid: "授業のデータに不備があります",
} as const;
