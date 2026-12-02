// URL の :id を読む。数字だけでできた文字のときだけ数にする（"abc"・"1abc"・無しは null）
export function parseId(value: string | undefined): number | null {
  if (value === undefined || !/^[0-9]+$/.test(value)) return null;
  return Number(value);
}
