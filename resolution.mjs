// Render density and post-processing are separate on touch screens.
// Keep resolution stable through loading stalls, hitstop and backgrounding.
export function duelScale(w, h, dpr, mobile, preset) {
  const budget = mobile
    ? preset === 'Low FX'
      ? 1200000
      : 2500000
    : preset === 'Low FX'
      ? 740000
      : 1900000
  return Math.min(dpr, mobile ? 3 : 1.4, Math.sqrt(budget / (w * h)))
}
