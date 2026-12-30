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

// Measure sustained frame pacing, ignoring tab suspension and one-off stalls.
// A longer recovery interval avoids reallocating buffers around every hit.
export function mobilePacing(base) {
  let elapsed = 0,
    frames = 0,
    stable = 0,
    level = 0,
    warmup = 0.8
  return (dt) => {
    if (dt <= 0 || dt > 0.1) return
    if (warmup > 0) {
      warmup -= dt
      return
    }
    elapsed += dt
    frames++
    if (elapsed < 1) return
    const average = elapsed / frames
    elapsed = frames = 0
    stable = average < 0.019 ? stable + 1 : 0
    if (average > 0.024 && level < 2) level++
    else if (stable >= 5 && level > 0) level--
    else return
    stable = 0
    warmup = 0.5
    return Math.min(base, Math.max(1.5, base * (1 - level * 0.14)))
  }
}
