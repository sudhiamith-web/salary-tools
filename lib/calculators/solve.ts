// Smallest x in [lo, hi] with fn(x) >= target. Tax marginal relief can make
// take-home dip slightly as pay rises, so scan first and then bisect.
export function smallestMeeting(fn: (x: number) => number, target: number, lo: number, hi: number): number {
  if (fn(lo) >= target) return lo;
  const step = (hi - lo) / 2000;
  let a = lo;
  let b = lo;
  while (b < hi) {
    a = b;
    b = Math.min(hi, b + step);
    if (fn(b) >= target) break;
  }
  for (let i = 0; i < 40; i++) {
    const mid = (a + b) / 2;
    if (fn(mid) >= target) b = mid;
    else a = mid;
  }
  return b;
}
