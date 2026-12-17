const DIGITS = "۰۱۲۳۴۵۶۷۸۹";

export function faNum(value: number | string): string {
  return String(value).replace(/\d/g, (d) => DIGITS[Number(d)] ?? d);
}

export const ORDINALS = ["اول", "دوم", "سوم", "چهارم", "پنجم", "ششم", "هفتم"] as const;

export function displayName(name: string): string {
  const trimmed = name.trim();
  return trimmed.length > 0 ? trimmed : "رهرو";
}

export function choiceOrder(seed: number): number[] {
  const arr = [0, 1, 2, 3];
  let s = (seed * 17 + 11) >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}
