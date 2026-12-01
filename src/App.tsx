import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import gsap from 'gsap'
import { Clock } from './components/clock/Clock'
import { RimGems, SecretNote, SecretPivot, SecretTarget } from './components/discoveries/DiscoveryUI'
import { FinaleOverlay } from './components/discoveries/FinaleOverlay'
import { useDiscovery } from './components/discoveries/useDiscovery'
import { Environment } from './components/environment/Environment'
import { eras, initialEraIndex } from './data/eras'
import { discoveries, discoveryByEra } from './data/discoveries'
import type { Era } from './data/eras'
import { artAt, atmosphereAt, createClockMotion, nearestHour, smooth } from './data/choreography'
import type { ClockFrame, ClockMotion } from './data/choreography'
import { useReducedMotion } from './hooks/useReducedMotion'

function clockColors(era: Era) {
  const [highlight, brass, shadow] = era.metal
  const [base, mood, glow] = era.palette
  const pale = era.id === '1989' || era.id === 'lover'
  return {
    '--metal-highlight': highlight,
    '--metal-brass': brass,
    '--metal-shadow': shadow,
    '--dial-light': era.id === 'lover' ? '#8b5f90' : mood,
    '--dial-dark': era.id === 'lover' ? '#523b64' : base,
    '--scene-glow': glow,
    '--interface-ink': pale ? '#25213b' : '#f9ebd4',
    '--interface-muted': pale ? '#382d4b' : '#f6e0bd',
    '--interface-trim': pale ? '#694a67' : '#edc994',
    '--interface-shadow': pale ? '#fff0e882' : '#0c0a17c5',
  }
}

const rimIds = eras.map((_, index) => discoveryByEra.get(index)!.id)

const initialColors = clockColors(eras[initialEraIndex]) as CSSProperties

function Wordmark() {
  return (
    <div className="wordmark" aria-hidden="true">
      <svg viewBox="0 0 44 44" fill="none">
        <circle cx="22" cy="22" r="17.7" stroke="currentColor" strokeOpacity=".62" strokeWidth=".75"/>
        <ellipse cx="22" cy="22" rx="20.4" ry="8.1" transform="rotate(-37 22 22)"
          stroke="currentColor" strokeOpacity=".65" strokeWidth=".7"/>
        <path d="M22 7v30M7 22h30m-15-9 2.3 6.7L31 22l-6.7 2.3L22 31l-2.3-6.7L13 22l6.7-2.3Z"
          stroke="currentColor" strokeWidth=".78"/>
        <circle cx="38" cy="10" r="1.7" fill="currentColor"/>
      </svg>
      <span>Meet Me at <em>Midnight</em></span>
    </div>
  )
}

function Meridian() {
  return (
    <div className="meridian" aria-hidden="true">
      {[0, 1].map((side) => (
        <svg key={side} viewBox="0 0 94 40" fill="none">
          <path d="M5 20h81M44 13v14m-7-7h14M8 15l5 5-5 5-5-5Zm73 0 5 5-5 5-5-5Z" stroke="currentColor" strokeWidth=".7"/>
          <circle cx="44" cy="20" r="11.5" stroke="currentColor" strokeWidth=".6" strokeDasharray="1 3"/>
          <circle cx="44" cy="20" r="2.5" fill="currentColor"/>
          <path d="M30 9h29m-29 22h29" stroke="currentColor" strokeWidth=".5" opacity=".51"/>
        </svg>
      ))}
    </div>
  )
}

function OpeningEngraving() {
  return (
    <svg className="opening-engraving" viewBox="0 0 660 660" aria-hidden="true">
      <g className="opening-engraving__orbits" fill="none" transform="rotate(-90 330 330)">
        {[87, 162, 232, 307].map((radius) => (
          <circle key={radius} cx="330" cy="330" r={radius} pathLength="1" />
        ))}
        <ellipse cx="330" cy="330" rx="286" ry="136" pathLength="1" transform="rotate(37 330 330)" />
        <ellipse cx="330" cy="330" rx="286" ry="136" pathLength="1" transform="rotate(-42 330 330)" />
        <path d="M330 330V14m0 316h316M330 330v316m0-316H14" pathLength="1" />
      </g>
      <g className="opening-engraving__star">
        <circle cx="330" cy="330" r="3.3" fill="#fff0cb" />
        <path d="M330 301q0 29 29 29-29 0-29 29 0-29-29-29 29 0 29-29Z" />
        <path d="m322 322 16 16m0-16-16 16" fill="none" stroke="#f2ce89" strokeWidth=".75" />
      </g>
    </svg>
  )
}

function Flauron({ mirrored = false }: { mirrored?: boolean }) {
  return (
    <svg className="flauron" data-mirror={mirrored} viewBox="0 0 49 14" fill="none" aria-hidden="true">
      <path d="M0 7h47M17 7c7 0 12-5 17-5 4 0 4 5 0 5m-1 0c4 0 4 5 0 5-5 0-10-5-17-5m25 0 3-3 3 3-3 3Z"
        stroke="currentColor" strokeWidth=".72"/>
    </svg>
  )
}

function EraCaption({ selected, reduced, motion }: { selected: number; reduced: boolean; motion: ClockMotion }) {
  const layers = useRef<(HTMLDivElement | null)[]>([])
  useLayoutEffect(() => {
    layers.current.forEach((layer) => { if (layer) layer.style.visibility = 'hidden' })
    let shown = -1
    const paint = (frame: ClockFrame) => {
      const pose = artAt(frame, reduced)
      const next = pose?.index ?? -1
      if (shown !== next && layers.current[shown]) layers.current[shown]!.style.visibility = 'hidden'
      shown = next
      if (!pose) return

      const layer = layers.current[pose.index]!
      const opacity = pose.act === 'rest' ? 1 : pose.act === 'enter'
        ? smooth(.17, .79, pose.progress) : 1 - smooth(.15, .91, pose.progress)
      const offset = pose.act === 'exit' ? -6 * (1 - opacity) : 7 * (1 - opacity)
      layer.style.visibility = opacity > .001 ? 'visible' : 'hidden'
      layer.style.opacity = String(opacity)
      layer.style.transform = 'translateY(' + offset + 'px)'
    }
    paint(motion.read())
    return motion.subscribe(paint)
  }, [motion, reduced])
  const active = eras[selected]

  return (
    <section className="era-caption" aria-label="Selected era">
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {active.roman} · {active.name} · {active.year}
      </div>
      {eras.map((era, index) => (
        <div className="era-caption__layer swap-layer" key={era.id} data-initial={index === initialEraIndex}
          data-long={era.name.length > 18} aria-hidden="true"
          ref={(element) => { layers.current[index] = element }}>
          <div className="era-caption__folio">
            <Flauron />
            <span>Era {era.roman}</span>
            <svg className="era-caption__diamond" viewBox="0 0 10 10"><path d="M5 1 9 5 5 9 1 5Z" fill="currentColor" /></svg>
            <time dateTime={String(era.year)}>{era.year}</time>
            <Flauron mirrored />
          </div>
          <p className="era-caption__name">{era.name}</p>
        </div>
      ))}
    </section>
  )
}

function GestureIcon() {
  return (
    <svg viewBox="0 0 30 30" fill="none" aria-hidden="true">
      <circle cx="15" cy="15" r="13.5" stroke="currentColor" strokeOpacity=".48" strokeWidth=".65"/>
      <path d="M20.5 17.5a6 6 0 1 1-1.1-6.9m-.4-3.1.8 3.4-3.5.4M15 15l3 4m-3-5v2"
        stroke="currentColor" strokeWidth=".85" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

export default function App() {
  const [selected, select] = useState(initialEraIndex)
  const [motion] = useState(createClockMotion)
  const reduced = useReducedMotion()
  const root = useRef<HTMLDivElement>(null)
  const clockStage = useRef<HTMLDivElement>(null)
  const secret = useDiscovery(motion, root)

  useLayoutEffect(() => {
    const page = root.current!
    function reveal({ opening }: ClockFrame) {
      if (opening === undefined || reduced) {
        delete page.dataset.opening
        return
      }
      page.dataset.opening = 'true'
      const values = {
        dark: 1 - smooth(.44, .91, opening),
        star: smooth(.035, .18, opening) * (1 - smooth(.47, .73, opening)),
        lines: smooth(.16, .63, opening),
        engraving: 1 - smooth(.53, .79, opening),
        ring: smooth(.28, .59, opening),
        body: smooth(.30, .62, opening),
        title: smooth(.75, .97, opening),
        ui: smooth(.85, 1, opening),
      }
      for (const [name, value] of Object.entries(values)) page.style.setProperty('--opening-' + name, String(value))
    }
    reveal(motion.read())
    return motion.subscribe(reveal)
  }, [motion, reduced])

  useLayoutEffect(() => {
    const page = root.current
    const stage = clockStage.current
    if (!page || !stage) return

    function alignDial() {
      const pageBounds = page!.getBoundingClientRect()
      const bounds = stage!.getBoundingClientRect()
      page!.style.setProperty('--dial-x', bounds.left + bounds.width / 2 - pageBounds.left + 'px')
      page!.style.setProperty('--dial-y', bounds.top + bounds.height / 2 - pageBounds.top + 'px')
      page!.style.setProperty('--dial-size', stage!.offsetWidth + 'px')
    }

    const observer = new ResizeObserver(alignDial)
    observer.observe(page)
    observer.observe(stage)
    alignDial()
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    const page = root.current
    if (!page || reduced || !window.matchMedia('(pointer: fine)').matches) return

    const offset = { x: 0, y: 0 }
    const paint = () => {
      page.style.setProperty('--pointer-x', offset.x + 'px')
      page.style.setProperty('--pointer-y', offset.y + 'px')
    }
    const moveX = gsap.quickTo(offset, 'x', { duration: .75, ease: 'power3.out', onUpdate: paint })
    const moveY = gsap.quickTo(offset, 'y', { duration: .75, ease: 'power3.out', onUpdate: paint })
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      moveX((event.clientX / window.innerWidth - .5) * 54)
      moveY((event.clientY / window.innerHeight - .5) * 35)
    }
    const center = () => { moveX(0); moveY(0) }
    page.addEventListener('pointermove', move, { passive: true })
    page.addEventListener('pointerleave', center)

    return () => {
      page.removeEventListener('pointermove', move)
      page.removeEventListener('pointerleave', center)
      gsap.killTweensOf(offset)
      page.style.removeProperty('--pointer-x')
      page.style.removeProperty('--pointer-y')
    }
  }, [reduced])

  useLayoutEffect(() => {
    const page = root.current!
    let pairing = ''
    let interpolate: ((progress: number) => ReturnType<typeof clockColors>) | undefined
    const paintPalette = (frame: ClockFrame) => {
      const from = reduced ? nearestHour(frame.angle) : frame.from
      const to = reduced ? from : frame.to
      const key = from + ':' + to
      if (key !== pairing) {
        pairing = key
        interpolate = gsap.utils.interpolate(clockColors(eras[from]), clockColors(eras[to]))
      }
      const palette = interpolate!(reduced ? 1 : atmosphereAt(frame).lighting)
      for (const [property, value] of Object.entries(palette)) page.style.setProperty(property, value)
    }
    paintPalette(motion.read())
    return motion.subscribe(paintPalette)
  }, [motion, reduced])

  return (
    <div className="experience" ref={root} style={initialColors} data-opening={reduced ? undefined : 'true'}
      data-finale={secret.finale ? 'true' : undefined}>
      <h1 className="sr-only">Meet Me at Midnight</h1>
      <Environment motion={motion} reduced={reduced} discovery={secret.stage} />
      <div className="experience__frame" aria-hidden="true">
        <i /><i /><i /><i />
      </div>

      <header className="experience__header" inert={Boolean(secret.finale)}>
        <Wordmark />
        <div className="experience__descriptor">
          <span aria-hidden="true">✧</span>
          <span>A celestial almanac</span>
        </div>
      </header>

      <main className="experience__center" inert={Boolean(secret.finale)}>
        <div className="clock-stage" ref={clockStage}>
          <Meridian />
          <OpeningEngraving />
          <Clock selected={selected} reduced={reduced} select={select} motion={motion}
            rim={<RimGems found={secret.found} ids={rimIds} unlocked={secret.unlocked}/>}
            hiddenHour={<SecretPivot unlocked={secret.unlocked} ready={secret.ready} enter={secret.enter} buttonRef={secret.pivot}/>}
          />
        </div>
        <EraCaption selected={selected} reduced={reduced} motion={motion} />
      </main>

      <footer className="experience__footer" inert={Boolean(secret.finale)}>
        <p className="experience__hint">
          <GestureIcon />
          <span>Drag the hand or select an hour</span>
        </p>
        <div className="experience__discovery">
          {(secret.found.size===0||secret.unlocked)&&<span className="secret-hint">
            {secret.unlocked ? 'Another hour waits at the center.' : 'Every hour holds a secret.'}
          </span>}
          <span className="secret-count" role="status">{secret.found.size} / {discoveries.length} secrets discovered</span>
        </div>
        <small className="experience__disclaimer">Unofficial fan project</small>
      </footer>
      {secret.item&&<SecretTarget key={secret.item.id} item={secret.item} stage={secret.stage} cue={secret.visual} onDiscover={secret.discover}/>}
      {secret.note&&<SecretNote cue={secret.note} dismiss={secret.dismiss}/>}
      {secret.finale&&<FinaleOverlay run={secret.finale} root={root} reduced={reduced} onExit={secret.exit} onSkip={secret.skip}/>}
    </div>
  )
}
