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
  lift: number
}

type FloatingBubble = Bubble & { vx: number; vy: number; home: number; life: number; age: number; buoyancy: number; size: number; delay: number }
type Pop = { x: number; y: number; radius: number; age: number; droplets: { angle: number; speed: number; life: number }[] }

export function createBubbleField() {
  const random = seededRandom(3721987)
  const bubbles: FloatingBubble[] = []
  const pops: Pop[] = []
  let count = 0

  function spawn(index: number, initial: boolean): FloatingBubble {
    const hero = index < 3
    const depth = hero ? .78 + random() * .22 : .10 + random() * .62
    const bank = index % 2 === 0 ? 0 : 1
    const home = hero ? [.18, .83, .045][index] : bank === 0 ? .06 + .233 * random() : .724 + .234 * random()
    const life = hero ? 28 + random() * 20 : 12 + random() * 23
    const slot = (Math.floor(index / 2) * 5 % 9 + (bank ? .5 : 0)) / 9
    const entry = hero ? [.31, .66, .86][index] : .085 + slot * .79 + random() * .079
    return {
      x: home, y: initial ? entry : hero ? .94 + random() * .12 : 1.025 + random() * .12,
      vx: (random() - .5) * .031, vy: -.013 - random() * .018, home,
      radius: 0, alpha: 0, depth, size: hero ? [1, .84, .73][index] : .12 + depth ** 1.4 * .67,
      seed: 400 * random(), wobble: 0, lift: 0, life,
      age: initial ? 3 + life * random() * .36 : -random() * (hero ? 1.7 : 4.5),
      delay: hero ? [.21, .36, .46][index] : .025 + random() * .26,
      buoyancy: hero ? .014 + random() * .012 : .022 + random() * .031,
    }
  }

  function step(dt: number, time: number, view: Viewport, pointer: PointerField, formation: number, leaving: boolean) {
    const { width, height } = view
    const desired = width < 550 ? 11 : 17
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
      const dy = (b.y + b.lift - pointer.y) * height
      const distance = Math.hypot(dx, dy)
      const force = pointer.active && distance < 135 ? ((1 - distance / 135) ** 2 * pointer.strength) / Math.max(6, distance) : 0
      b.vx = approach(b.vx, gust + restoring + dx * force * .17, 2.1 + b.depth, dt)
      b.vy = approach(b.vy, -b.buoyancy + eddy + dy * force * .1, 1.6 + b.depth, dt)
      b.x += b.vx * dt
      b.y += b.vy * dt
      const detach = Math.min(1, Math.max(0, (formation - b.delay) / (1 - b.delay)))
      const formed = detach * detach * (3 - 2 * detach)
      const growing = Math.min(1, b.age / (i < 3 ? 3.1 : 1.9))
      b.radius = Math.min(width * (width < 550 ? .204 : .133), height * .171, 184)
        * b.size * (leaving ? .86 + .14 * formed : .07 + .93 * Math.sqrt(formed)) * (.34 + .66 * Math.sqrt(growing))
      b.lift = (1 - formed) * (leaving ? -.46 - b.depth * .22 : .13 + b.depth * .21)
      b.alpha = fadeEdges(b.age, b.life, 2.1, 3.5) * (.58 + b.depth * .40) * Math.min(1, formed * 2.7)
      b.wobble = (noise(b.seed * 2.13 + time * .71) - .5) * .14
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
      const dy = (b.y + b.lift - y) * view.height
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
      x: b.x, y: b.y + b.lift, radius: b.radius, age: 0,
      droplets: Array.from({ length: 15 }, (_, i) => ({
        angle: i * Math.PI * 2 / 15 + (random() - .5) * .43,
        speed: 21 + random() * (30 + b.radius * .81), life: .29 + random() * .62,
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
    const y = (b.y + b.lift) * view.height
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
