export function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}

export function polar(radius: number, angle: number, cx = 330, cy = 330) {
  const radians = angle * Math.PI / 180
  return {
    x: cx + Math.sin(radians) * radius,
    y: cy - Math.cos(radians) * radius,
  }
}
