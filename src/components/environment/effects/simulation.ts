export type PointerField = {
  x: number
  y: number
  active: boolean
  strength: number
  impulseX: number
  impulseY: number
  impulseAge: number
}

export type Viewport = { width: number; height: number }
export type EraBlend = { from: number; to: number; mix: number }

export function weightOf(era: number, blend: EraBlend) {
  if (blend.to === era) return blend.mix
  return blend.from === era ? 1 - blend.mix : 0
}

export function fadeEdges(age: number, life: number, fadeIn = .8, fadeOut = 1.5) {
  return Math.max(0, Math.min(1, age / fadeIn, (life - age) / fadeOut))
}

function hash(index: number) {
  let bits = Math.imul(index ^ (index >>> 16), 0x45d9f3b)
  bits = Math.imul(bits ^ (bits >>> 16), 0x45d9f3b)
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296
}

export function noise(value: number) {
  const start = Math.floor(value)
  const shift = value - start
  const a = hash(start)
  return a + (hash(start + 1) - a) * shift * shift * (3 - 2 * shift)
}

export function approach(current: number, target: number, drag: number, dt: number) {
  return target + (current - target) * Math.exp(-drag * dt)
}

export function redGust(time:number) {
  const lull = Math.max(0, (noise(time*.125+94.6)-.54)/.46)
  return lull*lull*(.72+.28*noise(time*.58+12.1))
}

export function meadowBreeze(time: number) {
  const swell = Math.max(0, (noise(time * .17 + 64.3) - .46) / .54)
  return (noise(time * .32 + 5.7) - .46) * .43 + swell * swell * .81
}
