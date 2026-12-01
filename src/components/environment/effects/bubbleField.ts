import { seededRandom } from '../../../data/geometry'
import { approach, fadeEdges, noise } from './simulation'
import type { PointerField, Viewport } from './simulation'

export type Bubble = {
  x: number
  y: number
  radius: number
  alpha: number
  depth: number
  seed: number
  wobble: number
}

type FloatingBubble = Bubble & { vx: number; vy: number; home: number; life: number; age: number; buoyancy: number; size: number }
type Pop = { x: number; y: number; radius: number; age: number; droplets: { angle: number; speed: number; life: number }[] }

export function createBubbleField() {
  const random = seededRandom(3721987)
  const bubbles: FloatingBubble[] = []
  const pops: Pop[] = []
  let count = 0

  function spawn(index: number, initial: boolean): FloatingBubble {
    const depth = .17 + random() * .83
    const bank = index % 2 === 0 ? 0 : 1
    const home = bank === 0 ? .085 + .188 * random() : .735 + .184 * random()
    const life = 11 + random() * 17
    const slot = (Math.floor(index / 2) * 5 % 9 + (bank ? .5 : 0)) / 9
    return {
      x: home, y: initial ? .105 + slot * .77 + random() * .092 : 1.045 + random() * .12,
      vx: (random() - .5) * .038, vy: -.019 - random() * .029, home,
      radius: 0, alpha: 0, depth, size: .37 + depth ** 1.6 * .64,
      seed: 400 * random(), wobble: 0, life, age: initial ? 1.6 + life * random() * .53 : -random() * 5.2,
      buoyancy: .018 + (.014 + random() * .036) * depth,
    }
  }

  function step(dt: number, time: number, view: Viewport, pointer: PointerField) {
    const { width, height } = view
    const desired = width < 550 ? 9 : 15
    while (bubbles.length < desired) bubbles.push(spawn(bubbles.length, true))
    count = desired

    for (let i = 0; i < count; i++) {
      let b = bubbles[i]
      b.age += dt
      if (b.age > b.life || b.y < -.11) b = bubbles[i] = spawn(i, false)
      if (b.age < 0) { b.alpha = 0; continue }

      const gust = (noise(b.seed + time * .49 + b.y * 2.1) - .5) * .068
      const eddy = (noise(b.seed * 3.4 + time * .74) - .5) * .016
      const restoring = (b.home - b.x) * .38
      const dx = (b.x - pointer.x) * width
      const dy = (b.y - pointer.y) * height
      const distance = Math.hypot(dx, dy)
      const force = pointer.active && distance < 135 ? ((1 - distance / 135) ** 2 * pointer.strength) / Math.max(6, distance) : 0
      b.vx = approach(b.vx, gust + restoring + dx * force * .17, 2.1 + b.depth, dt)
      b.vy = approach(b.vy, -b.buoyancy + eddy + dy * force * .1, 1.6 + b.depth, dt)
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.radius = Math.min(width * .096, height * .076, 64) * b.size * (width < 550 ? 1 : .87)
      b.alpha = fadeEdges(b.age, b.life, 1.55, 2.8) * (.54 + b.depth * .44)
      b.wobble = (noise(b.seed * 2.13 + time * .65) - .5) * .15
    }

    for (let i = pops.length - 1; i >= 0; i--) {
      pops[i].age += dt
      if (pops[i].age > 1.15) pops.splice(i, 1)
    }
  }

  function hit(x: number, y: number, view: Viewport) {
    let best = -1
    let depth = -Infinity
    for (let i = 0; i < count; i++) {
      const b = bubbles[i]
      if (b.alpha < .27 || b.depth <= depth) continue
      const dx = (b.x - x) * view.width
      const dy = (b.y - y) * view.height
      if (dx * dx + dy * dy <= (b.radius + 4) ** 2) {
        best = i
        depth = b.depth
      }
    }
    return best
  }

  function pop(index: number) {
    const b = bubbles[index]
    if (!b || b.alpha < .27) return
    if (pops.length >= 5) pops.shift()
    pops.push({
      x: b.x, y: b.y, radius: b.radius, age: 0,
      droplets: Array.from({ length: 9 }, (_, i) => ({
        angle: i * Math.PI * 2 / 9 + (random() - .5) * .43,
        speed: 17 + random() * 68, life: .29 + random() * .62,
      })),
    })
    b.alpha = 0
    b.age = b.life
  }

  function drawPops(ctx: CanvasRenderingContext2D, view: Viewport, weight: number) {
    for (const { x, y, radius, age, droplets } of pops) {
      const cx = x * view.width
      const cy = y * view.height
      for (let band = 0; band < 2; band++) {
        const t = age - band * .092
        if (t < 0 || t > .88) continue
        const r = radius * (.82 + 1.13 * t) + t * 21
        ctx.globalAlpha = (1 - t / .88) ** 2 * weight * (band ? .43 : .8)
        ctx.strokeStyle = band ? '#a6e5f5' : '#fff1ff'
        ctx.lineWidth = band ? .72 : 1.25
        ctx.beginPath()
        ctx.ellipse(cx, cy, r, r * (.96 + t * .06), 0, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.fillStyle = '#ffeffe'
      for (const { angle, speed, life } of droplets) {
        if (age > life) continue
        const momentum = radius * .83 + speed * (1 - Math.exp(-age * 2.6)) / 2.6
        ctx.globalAlpha = (1 - age / life) ** 1.3 * weight * .86
        ctx.beginPath()
        ctx.arc(cx + Math.cos(angle) * momentum, cy + Math.sin(angle) * momentum + 21 * age * age, .85 + (1 - age / life), 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
  }

  return { bubbles, get count() { return count }, get popCount() { return pops.length }, step, hit, pop, drawPops }
}

export function drawFlatBubbles(
  ctx: CanvasRenderingContext2D, bubbles: readonly Bubble[], count: number, view: Viewport, weight: number, time: number,
) {
  for (let i = 0; i < count; i++) {
    const b = bubbles[i]
    if (b.alpha < .025) continue
    const { radius: r } = b
    const x = b.x * view.width
    const y = b.y * view.height
    const hue = (b.seed * 2.1 + 18 * time) % 360
    const rim = ctx.createConicGradient(time * .17 + b.seed, x, y)
    for (let band = 0; band <= 6; band++) {
      rim.addColorStop(band / 6, 'hsl(' + (hue + band * 60) + ' 90% 78% / ' + (band % 2 ? .77 : .63) + ')')
    }
    ctx.globalAlpha = b.alpha * weight
    ctx.lineWidth = Math.max(.8, r * .055)
    ctx.strokeStyle = rim
    ctx.beginPath()
    ctx.ellipse(x, y, r * (1 + b.wobble), r * (1 - b.wobble), b.wobble * 2, 0, Math.PI * 2)
    ctx.stroke()
    ctx.lineWidth = Math.max(1, r * .04)
    ctx.strokeStyle = '#fff9ffce'
    ctx.beginPath()
    ctx.ellipse(x, y, r * .90, r * .89, b.wobble * 2, 3.65, 4.56)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}
