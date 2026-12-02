import { eras, hourDegrees, initialEraIndex, wrapHour } from './eras'

const clamp = (value: number) => Math.max(0, Math.min(1, value))
export const mix = (a: number, b: number, progress: number) => a + (b - a) * progress

export function smooth(start: number, end: number, value: number) {
  const t = clamp((value - start) / (end - start))
  return t * t * (3 - 2 * t)
}

export function nearestHour(angle: number) {
  return wrapHour(Math.round(angle / hourDegrees) - 1)
}

export function shortestDelta(target: number, from: number) {
  return ((target - from + 180) % 360 + 360) % 360 - 180
}

export type ClockFrame = {
  angle: number
  from: number
  to: number
  progress: number
  sector: number | null
  direction: 1 | -1
  settled: boolean
  impactAt: number | null
  opening?: number
  anticipation?: number
  transit?: boolean
  finale?: { act: 'exit' | 'enter'; progress: number }
}

export function frameAtAngle(angle: number, previous: ClockFrame): ClockFrame {
  const hour = angle / hourDegrees - 1
  const detent = Math.round(hour)
  const sector = Math.floor(hour)
  const direction = sector === previous.sector
    ? previous.direction : angle >= previous.angle ? 1 : -1
  if (Math.abs(hour - detent) < 0.00001) {
    const index = wrapHour(detent)
    return { angle, from: index, to: index, progress: 1, sector: null, direction, settled: false, impactAt: null }
  }

  const from = direction > 0 ? sector : sector + 1
  const to = direction > 0 ? sector + 1 : sector
  return {
    angle, from: wrapHour(from), to: wrapHour(to), progress: clamp((hour - from) * direction),
    sector, direction, settled: false, impactAt: null,
  }
}

export const openingAngle = (initialEraIndex + 1) * hourDegrees - 49

export function createClockMotion() {
  const initial: ClockFrame = {
    angle: openingAngle,
    from: initialEraIndex, to: initialEraIndex, progress: 1,
    sector: null, direction: 1, settled: false, impactAt: null, opening: 0,
  }
  let frame = initial
  const listeners = new Set<(frame: ClockFrame) => void>()

  function publish(next: ClockFrame) {
    frame = next
    listeners.forEach((listener) => listener(next))
  }

  return {
    read: () => frame,
    subscribe(listener: (frame: ClockFrame) => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    sweep(angle: number, transit = false) {
      publish({ ...frameAtAngle(angle, frame), transit })
    },
    open(angle: number, opening: number) {
      publish({ ...initial, angle, opening })
    },
    prepare(anticipation: number) {
      publish({ ...frame, anticipation, impactAt: null })
    },
    stageFinale(index: number, act: 'exit' | 'enter', progress: number) {
      publish({
        angle: (index+1)*hourDegrees, from:index, to:index, progress:1,
        sector:null, direction:frame.direction, settled:false, impactAt:null, finale:{act,progress},
      })
    },
    land(angle: number, impact: boolean) {
      const index = nearestHour(angle)
      publish({
        angle, from: index, to: index, progress: 1, sector: null,
        direction: frame.direction, settled: true, impactAt: impact ? performance.now() : null,
      })
    },
  }
}

export type ClockMotion = ReturnType<typeof createClockMotion>
type Cover = 'pollen' | 'gold' | 'amethyst' | 'gust' | 'surf' | 'smoke' | 'pearl' | 'fog' | 'ember' | 'stars' | 'ink' | 'velvet'
type ActTiming = {
  exitEnd: number
  enterStart: number
  cover: Cover
  coverStrength: number
  impact: 'glow' | 'flash' | 'halo' | 'focus' | 'stage'
}

export const eraChoreography = {
  debut:         { exitEnd: .43, enterStart: .55, cover: 'pollen',   coverStrength: .76, impact: 'glow' },
  fearless:      { exitEnd: .45, enterStart: .54, cover: 'gold',     coverStrength: .94, impact: 'glow' },
  'speak-now':   { exitEnd: .46, enterStart: .51, cover: 'amethyst', coverStrength: .87, impact: 'halo' },
  red:           { exitEnd: .46, enterStart: .54, cover: 'gust',     coverStrength: .90, impact: 'focus' },
  '1989':        { exitEnd: .44, enterStart: .52, cover: 'surf',     coverStrength: .96, impact: 'flash' },
  reputation:    { exitEnd: .44, enterStart: .53, cover: 'smoke',    coverStrength: .99, impact: 'focus' },
  lover:         { exitEnd: .45, enterStart: .52, cover: 'pearl',    coverStrength: .96, impact: 'halo' },
  folklore:      { exitEnd: .46, enterStart: .55, cover: 'fog',      coverStrength: .97, impact: 'focus' },
  evermore:      { exitEnd: .42, enterStart: .56, cover: 'ember',    coverStrength: .88, impact: 'glow' },
  midnights:     { exitEnd: .43, enterStart: .53, cover: 'stars',    coverStrength: .85, impact: 'halo' },
  poets:         { exitEnd: .39, enterStart: .55, cover: 'ink',      coverStrength: 1,   impact: 'focus' },
  showgirl:      { exitEnd: .46, enterStart: .57, cover: 'velvet',   coverStrength: 1,   impact: 'stage' },
} satisfies Record<(typeof eras)[number]['id'], ActTiming>

export const actTiming = eras.map(({ id }): ActTiming => eraChoreography[id])
export type ArtPose = { index: number; act: 'rest' | 'enter' | 'exit'; progress: number }

export function materialProgress(pose: ArtPose | null) {
  if (!pose) return 0
  const { progress, act } = pose
  if (act === 'rest') return 1
  if (act === 'exit') return 1 - smooth(0, 1, progress)
  return smooth(0, 1, progress)
}

export function artAt(frame: ClockFrame, reduced = false): ArtPose | null {
  if (!reduced && frame.finale) {
    const { act, progress }=frame.finale
    return {index:frame.from,act,progress}
  }
  if (!reduced && frame.opening !== undefined) {
    return { index: initialEraIndex, act: 'enter', progress: smooth(.48, .98, frame.opening) }
  }
  if (frame.transit && !reduced) return null
  if (reduced || frame.from === frame.to) {
    return { index: reduced ? nearestHour(frame.angle) : frame.to, act: 'rest', progress: 1 }
  }

  const exit = actTiming[frame.from].exitEnd
  const entry = actTiming[frame.to].enterStart
  if (frame.progress < exit) {
    return { index: frame.from, act: 'exit', progress: frame.progress / exit }
  }
  if (frame.progress >= entry) {
    return { index: frame.to, act: 'enter', progress: (frame.progress - entry) / (1 - entry) }
  }
  return null
}

export function atmosphereAt(frame: ClockFrame) {
  const from = actTiming[frame.from]
  if(frame.finale) {
    const travel=frame.finale.act==='exit'?frame.finale.progress:1-frame.finale.progress
    return {
      outgoingCover:from.cover,outgoingOpacity:smooth(.24,.95,travel)*from.coverStrength*.38,
      incomingCover:'stars' as const,incomingOpacity:0,lighting:1,
    }
  }
  const to = actTiming[frame.to]
  const strength = frame.from === frame.to ? 0
    : smooth(.12, from.exitEnd, frame.progress) * (1 - smooth(to.enterStart, .88, frame.progress))
  const handoff = smooth(from.exitEnd - .07, to.enterStart + .11, frame.progress)
  return {
    outgoingCover: from.cover,
    outgoingOpacity: Math.max(strength * (1 - handoff) * from.coverStrength, (frame.anticipation ?? 0) * .39,
      frame.transit ? .54 : 0),
    incomingCover: to.cover,
    incomingOpacity: strength * handoff * to.coverStrength,
    lighting: frame.from === frame.to ? 1 : smooth(.03, .97, frame.progress),
  }
}

// A gently tensioned hand accelerates through the handoff and spends most of
// the remaining time easing into its next detent.
export function dialEase(t: number) {
  const accelerate = smooth(0, .36, t) * .58
  const coast = 1 - (1 - t) ** 2.25
  return accelerate + .42 * coast
}
