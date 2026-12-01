import { useEffect, useRef } from 'react'
import { eras } from '../../data/eras'
import { artAt, atmosphereAt, nearestHour, smooth } from '../../data/choreography'
import type { ClockMotion } from '../../data/choreography'
import { drawActParticles, drawLandingParticles, drawParticles, particlesByEra } from './particles'
import { createBubbleField, drawFlatBubbles } from './effects/bubbleField'
import { drawFallbackAtmosphere } from './effects/fallbackAtmosphere'
import type { CelestialPose } from './effects/celestial'
import type { GpuEffects } from './effects/gpuEffects'
import { createLivingField } from './effects/livingParticles'
import { approach, weightOf } from './effects/simulation'
import type { EraBlend, PointerField, Viewport } from './effects/simulation'

const lover = 6
const coast = 4
const midnights = 9

export function ParticleField({ motion, reduced }: { motion: ClockMotion; reduced: boolean }) {
  const surface = useRef<HTMLCanvasElement>(null)
  const paint = useRef<HTMLCanvasElement>(null)
  const haze = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const front = paint.current!
    const back = surface.current!
    const fallback = haze.current!
    const world = front.closest<HTMLElement>('.experience')
    const ctx = front.getContext('2d')
    const atmosphere = fallback.getContext('2d')
    if (!ctx || !world || !atmosphere) return

    const root = world
    const view: Viewport = { width: 0, height: 0 }
    const pointer: PointerField = { x: .5, y: .5, active: false, strength: 0, impulseX: .5, impulseY: .5, impulseAge: 100 }
    const fields = new Map([
      [coast, createLivingField(false)],
      [midnights, createLivingField(true)],
    ])
    const bubbles = createBubbleField()
    let renderer: GpuEffects | null = null
    let disposed = false
    let request = 0
    let last = 0
    let time = 0
    const opened = performance.now()
    let lastImpact: number | null = null
    let loverWeight = 0
    let blend: EraBlend = { from: motion.read().to, to: motion.read().to, mix: 1 }
    let down: { id: number; x: number; y: number } | null = null

    // Use the 2D path immediately on devices without a WebGL2 context.
    const context = reduced ? null : back.getContext('webgl2', {
      alpha: true, antialias: false, powerPreference: 'low-power',
    })
    if (context) {
      void import('./effects/gpuEffects').then(({ createGpuEffects }) => {
        if (disposed) return
        renderer = createGpuEffects(back,context)
        if (view.width && view.height) renderer.resize(view)
      }).catch(() => { renderer?.dispose(); renderer = null })
    }

    function render(now: number, dt: number) {
      if (!ctx || !atmosphere || !view.width || !view.height) return
      time += dt
      pointer.strength = approach(pointer.strength, pointer.active ? 1 : 0, 7, dt)
      pointer.impulseAge = Math.min(100, pointer.impulseAge + dt)
      const frame = motion.read()
      const settled = reduced ? nearestHour(frame.angle) : frame.to
      blend = reduced ? { from: settled, to: settled, mix: 1 }
        : { from: frame.from, to: frame.to, mix: atmosphereAt(frame).lighting }
      const nextImpact = !reduced && frame.impactAt !== null && frame.impactAt !== lastImpact
      lastImpact = frame.impactAt
      const impactAge = frame.impactAt === null ? Infinity : Math.max(0, (now - frame.impactAt) / 1000)

      const pose = artAt(frame,reduced)
      const arrival = pose?.act === 'enter' ? smooth(0,1,pose.progress)
        : pose?.act === 'exit' ? 1-smooth(0,1,pose.progress) : 1
      const celestial: CelestialPose | null = pose?.index === midnights ? {
        opacity: smooth(.04,.84,arrival), action: pose.act, progress: arrival,
      } : null
      const atCoast = pose?.index === coast
      const waterReveal = atCoast ? arrival : 0
      const surge = reduced || !atCoast ? 0 : pose.act === 'enter'
        ? .98 * Math.sin(Math.PI * arrival) + .19 * arrival
        : frame.settled ? .19 * Math.exp(-impactAge*1.35) : 0

      ctx.clearRect(0,0,view.width,view.height)
      const indices = blend.from === blend.to ? [blend.to] : [blend.from, blend.to]
      for (const index of indices) {
        const weight = weightOf(index,blend)
        if (weight < .004) continue
        const field = fields.get(index)
        if (field && !reduced) {
          if (nextImpact && index === frame.to) field.trigger()
          const count = field.step(dt,view,pointer)
          field.paint(ctx,view,count,weight*.94)
        } else {
          const age = reduced ? 0 : frame.settled ? Math.max(0,(now-(frame.impactAt ?? opened))/1000)
            : index === frame.to ? frame.progress*2.4 : 3+frame.progress*1.6
          const strength = reduced ? .68 : frame.settled ? .93 : index === frame.to ? .79 : .77
          drawParticles(ctx,eras[index],particlesByEra[index],age,view.width,view.height,weight*strength,
            !reduced && frame.settled && frame.impactAt !== null ? impactAge : undefined)
        }
      }

      const bubbleWeight = pose?.index === lover ? smooth(.07,.88,arrival) : 0
      loverWeight = reduced ? 0 : bubbleWeight
      if (weightOf(lover,blend) > .003) {
        bubbles.step(dt,time,view,pointer)
        if (!reduced) bubbles.drawPops(ctx,view,bubbleWeight)
      }
      const useGpu = !reduced && Boolean(renderer?.available())
      root.dataset.livingGpu = String(useGpu)
      back.dataset.renderer = reduced ? 'static' : useGpu ? 'webgl' : 'canvas'
      front.dataset.bubblePops = String(bubbles.popCount)
      if (useGpu) {
        renderer!.paint({
          blend,time,dt,pointer,bubbles:bubbles.bubbles,bubbleCount:bubbles.count,
          bubbleOpacity:bubbleWeight,celestial,waterReveal,surge,
        })
      } else if (bubbleWeight > .002) {
        drawFlatBubbles(ctx,bubbles.bubbles,bubbles.count,view,bubbleWeight,time)
      }

      if (!reduced) {
        if (pose && pose.act !== 'rest') {
          drawActParticles(ctx,eras[pose.index].id,pose.act,arrival,view.width,view.height,particlesByEra[pose.index])
        }
        if (impactAge < 1.85) drawLandingParticles(ctx,eras[settled].id,impactAge,view.width,view.height,particlesByEra[settled])
      }

      if (!useGpu) {
        atmosphere.clearRect(0,0,view.width,view.height)
        drawFallbackAtmosphere(atmosphere,view,blend,time,pointer,waterReveal,surge)
      }
      back.style.visibility = useGpu ? 'visible' : 'hidden'
      fallback.style.visibility = useGpu ? 'hidden' : 'visible'
    }

    function resize() {
      const bounds = front.getBoundingClientRect()
      view.width = bounds.width
      view.height = bounds.height
      if (!view.width || !view.height) return
      const density = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1_950_000 / (view.width * view.height)))
      for (const [element, context] of [[front,ctx],[fallback,atmosphere]] as const) {
        element.width = Math.round(view.width * density)
        element.height = Math.round(view.height * density)
        context!.setTransform(density,0,0,density,0,0)
      }
      renderer?.resize(view)
      if (reduced) render(performance.now(),0)
    }

    function tick(now: number) {
      if (!last || now - last >= 31) {
        render(now, last ? Math.min(.065,(now-last)/1000) : 0)
        last = now
      }
      request = window.requestAnimationFrame(tick)
    }

    function visibility() {
      window.cancelAnimationFrame(request)
      last = 0
      if (!reduced && !document.hidden) request = window.requestAnimationFrame(tick)
    }

    function location(event: PointerEvent) {
      const { left, top } = front.getBoundingClientRect()
      pointer.x = (event.clientX - left) / view.width
      pointer.y = (event.clientY - top) / view.height
      pointer.active = true
    }

    function decoration(event: PointerEvent) {
      if (event.target instanceof Element && event.target.closest('button, .clock, header, footer, .era-caption')) return false
      const clock = root.querySelector('.clock')?.getBoundingClientRect()
      if (!clock) return true
      const distance = Math.hypot(event.clientX - clock.x - clock.width/2, event.clientY - clock.y - clock.height/2)
      return distance > clock.width * .485
    }

    function move(event: PointerEvent) {
      location(event)
      const hover = event.pointerType !== 'touch' && loverWeight > .47 && decoration(event) && bubbles.hit(pointer.x,pointer.y,view) !== -1
      root.classList.toggle('experience--bubble-hover',hover)
    }

    function leave() {
      pointer.active = false
      root.classList.remove('experience--bubble-hover')
    }

    function start(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0 || !decoration(event)) return
      location(event)
      down = { id: event.pointerId, x: event.clientX, y: event.clientY }
    }

    function release(event: PointerEvent) {
      const tap = down
      if (!tap || tap.id !== event.pointerId) return
      down = null
      if (!decoration(event) || Math.hypot(tap.x-event.clientX,tap.y-event.clientY) > 12) return
      location(event)
      if (loverWeight > .47) {
        const bubble = bubbles.hit(pointer.x,pointer.y,view)
        if (bubble !== -1) {
          bubbles.pop(bubble)
          root.classList.remove('experience--bubble-hover')
        }
      }
      if (weightOf(coast,blend) > .48 && pointer.y > .723) {
        pointer.impulseX = pointer.x
        pointer.impulseY = pointer.y
        pointer.impulseAge = 0
      }
      if (event.pointerType === 'touch') leave()
    }

    function cancel() {
      down = null
      leave()
    }

    const observer = new ResizeObserver(resize)
    observer.observe(front)
    resize()
    const unsubscribe = reduced ? motion.subscribe(() => render(performance.now(),0)) : undefined
    if (!reduced) {
      document.addEventListener('visibilitychange',visibility)
      root.addEventListener('pointermove',move,{ passive:true })
      root.addEventListener('pointerleave',leave)
      root.addEventListener('pointerdown',start)
      root.addEventListener('pointerup',release)
      root.addEventListener('pointercancel',cancel)
      visibility()
    }
    return () => {
      disposed = true
      observer.disconnect()
      unsubscribe?.()
      window.cancelAnimationFrame(request)
      renderer?.dispose()
      root.removeAttribute('data-living-gpu')
      leave()
      document.removeEventListener('visibilitychange',visibility)
      root.removeEventListener('pointermove',move)
      root.removeEventListener('pointerleave',leave)
      root.removeEventListener('pointerdown',start)
      root.removeEventListener('pointerup',release)
      root.removeEventListener('pointercancel',cancel)
    }
  }, [motion,reduced])

  return (
    <>
      <canvas className="environment__fluid" ref={haze} aria-hidden="true" />
      <canvas className="environment__fluid environment__fluid--webgl" ref={surface} aria-hidden="true" />
      <canvas className="environment__particles" ref={paint} aria-hidden="true" />
    </>
  )
}
