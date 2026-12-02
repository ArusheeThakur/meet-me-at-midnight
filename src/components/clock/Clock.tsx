import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react'
import gsap from 'gsap'
import { eras, hourDegrees, initialEraIndex, wrapHour } from '../../data/eras'
import { dialEase, nearestHour, openingAngle, shortestDelta, smooth } from '../../data/choreography'
import type { ClockMotion } from '../../data/choreography'
import { polar } from '../../data/geometry'
import { Dial, Pivot } from './Dial'
import { Emblems } from './Emblems'
import './clock.css'

const center = 330
const startingAngle = (initialEraIndex + 1) * hourDegrees

type ClockProps = {
  selected: number
  reduced: boolean
  select: (index: number) => void
  motion: ClockMotion
  paused: boolean
}

export function Clock({ selected, reduced, select, motion, paused }: ClockProps) {
  const dial = useRef<SVGSVGElement>(null)
  const hand = useRef<SVGGElement>(null)
  const hours = useRef<(HTMLButtonElement | null)[]>([])
  const position = useRef({ angle: reduced ? startingAngle : openingAngle })
  const travel = useRef<gsap.core.Timeline | null>(null)
  const introduction = useRef<gsap.core.Tween | null>(null)
  const detent = useRef<gsap.core.Tween | null>(null)
  const drag = useRef<{ id: number; lastAngle: number; startAngle: number } | null>(null)
  const command = useRef(selected)
  const [dragging, setDragging] = useState(false)
  const [indicated, setIndicated] = useState(initialEraIndex)
  const [checked, setChecked] = useState(initialEraIndex)

  function paintHand(angle: number) {
    hand.current?.setAttribute('transform', 'rotate(' + angle + ' 330 330)')
  }

  function sweep(transit = false) {
    const { angle } = position.current
    paintHand(angle)
    motion.sweep(angle, transit)
    setIndicated(nearestHour(angle))
  }

  function turnTo(index: number, mode: 'settle' | 'select', impact = true) {
    const state = position.current
    const delta = shortestDelta((index + 1) * hourDegrees, state.angle)
    const target = state.angle + delta
    travel.current?.kill()
    detent.current?.kill()
    command.current = index
    setChecked(index)

    function finish() {
      state.angle = target
      paintHand(target)
      setIndicated(index)
      motion.land(target, impact && !reduced)
      select(index)
      if (reduced || Math.abs(delta) < 0.02) return

      // The hand springs against its stop. The scene stays at the exact
      // detent, so the tiny rebound cannot reopen the adjacent act.
      const spring = { offset: Math.sign(delta) * .94 }
      paintHand(target + spring.offset)
      detent.current = gsap.to(spring, {
        offset: 0, duration: .46, ease: 'elastic.out(.71, .7)',
        onUpdate: () => paintHand(target + spring.offset),
      })
    }

    if (reduced || Math.abs(delta) < 0.02) {
      finish()
      return
    }

    const sweepTravel = gsap.timeline({ onComplete: finish })
    const span = Math.abs(delta) / hourDegrees
    if (mode === 'select') {
      const breath = { amount: 0 }
      sweepTravel.to(breath, {
        amount: 1, duration: .24, ease: 'sine.inOut',
        onUpdate: () => motion.prepare(breath.amount),
      })
    }
    if (span > 1.22) {
      const direction = Math.sign(delta)
      const source = state.angle + shortestDelta((nearestHour(state.angle) + 1) * hourDegrees, state.angle)
      const crossing = source + direction * hourDegrees * .49
      sweepTravel.to(state, {
        angle: direction * (crossing - state.angle) < 0 ? state.angle : crossing,
        duration: .45, ease: 'sine.inOut', onUpdate: () => sweep(),
      })
      sweepTravel.to(state, {
        angle: target - direction * hourDegrees * .5,
        duration: .27 + Math.min(.28, (span - 1) * .052), ease: 'sine.inOut', onUpdate: () => sweep(true),
      })
      sweepTravel.to(state, { angle: target, duration: 1.45, ease: 'power1.out', onUpdate: () => sweep() })
    } else {
      sweepTravel.to(state, {
        angle: target,
        duration: mode === 'settle' ? .43 + span * .47 : 1.92,
        ease: mode === 'settle' ? 'power2.out' : dialEase,
        onUpdate: () => sweep(),
      })
    }
    travel.current = sweepTravel
  }

  useLayoutEffect(() => {
    const state = position.current
    const target = (command.current + 1) * hourDegrees
    const finishOpening = () => {
      introduction.current?.kill()
      introduction.current = null
      state.angle = target
      paintHand(target)
      motion.land(target, false)
    }
    if (reduced && motion.read().opening !== undefined) finishOpening()
    else if (reduced && !motion.read().settled && drag.current === null) {
      finishOpening()
      setIndicated(command.current)
      select(command.current)
    }
    else if (motion.read().opening !== undefined) {
      const intro = { time: motion.read().opening ?? 0 }
      introduction.current = gsap.to(intro, {
        time: 1, duration: 4.2 * (1 - intro.time), ease: 'none',
        onUpdate: () => {
          state.angle = openingAngle + (target - openingAngle) * smooth(.34, .76, intro.time)
          paintHand(state.angle)
          motion.open(state.angle, intro.time)
        },
        onComplete: finishOpening,
      })
    }
    const skip = () => {
      if (motion.read().opening !== undefined) finishOpening()
    }
    window.addEventListener('pointerdown', skip, { capture: true, passive: true })
    window.addEventListener('keydown', skip, { capture: true })
    return () => {
      window.removeEventListener('pointerdown', skip, true)
      window.removeEventListener('keydown', skip, true)
      introduction.current?.kill()
      travel.current?.kill()
      detent.current?.kill()
    }
  }, [motion, reduced, select])

  useLayoutEffect(()=>{
    if(!paused) return
    introduction.current?.kill()
    travel.current?.kill()
    detent.current?.kill()
    drag.current=null
    command.current=selected
    position.current.angle=(selected+1)*hourDegrees
    paintHand(position.current.angle)
    const frame=window.requestAnimationFrame(()=>{
      setDragging(false)
      setIndicated(selected)
      setChecked(selected)
    })
    return ()=>window.cancelAnimationFrame(frame)
  },[paused,selected])

  function pointerAngle(event: PointerEvent<SVGGElement>) {
    const transform = dial.current?.getScreenCTM()
    if (!transform) return null

    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse())
    const x = point.x - center
    const y = center - point.y
    return Math.hypot(x, y) < 15 ? null : Math.atan2(x, y) * 180 / Math.PI
  }

  function handlePointerDown(event: PointerEvent<SVGGElement>) {
    if (event.button !== 0 || drag.current !== null) return

    const angle = pointerAngle(event)
    if (angle === null) return

    event.preventDefault()
    travel.current?.kill()
    detent.current?.kill()
    drag.current = { id: event.pointerId, lastAngle: angle, startAngle: position.current.angle }
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
  }

  function handlePointerMove(event: PointerEvent<SVGGElement>) {
    const gesture = drag.current
    if (gesture?.id !== event.pointerId) return

    const angle = pointerAngle(event)
    if (angle === null) return

    position.current.angle += shortestDelta(angle, gesture.lastAngle)
    gesture.lastAngle = angle
    sweep()
  }

  function finishGesture(event: PointerEvent<SVGGElement>, commit: boolean) {
    const gesture = drag.current
    if (gesture?.id !== event.pointerId) return
    if (commit) handlePointerMove(event)
    drag.current = null
    setDragging(false)

    const index = commit ? nearestHour(position.current.angle) : selected
    const moved = Math.abs(position.current.angle - gesture.startAngle) > .35 || index !== selected
    turnTo(index, 'settle', commit && moved)
  }

  function choose(index: number) {
    if (drag.current !== null || (index === command.current && motion.read().settled)) return
    turnTo(index, 'select')
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    let next: number
    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowRight':
        next = wrapHour(command.current + 1)
        break
      case 'ArrowDown':
      case 'ArrowLeft':
        next = wrapHour(command.current - 1)
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = eras.length - 1
        break
      default:
        return
    }
    event.preventDefault()
    choose(next)
    hours.current[next]?.focus()
  }

  return (
    <div className="clock" data-dragging={dragging}>
      <svg className="clock__svg" viewBox="0 0 660 660" aria-hidden="true" ref={dial}>
        <Dial selected={indicated} indicated={indicated} reduced={reduced} />
        <Emblems selected={indicated} reduced={reduced} />
        <g
          className="clock__hand" ref={hand}
          transform={'rotate(' + (reduced ? startingAngle : openingAngle) + ' 330 330)'}
          onPointerDown={handlePointerDown} onPointerMove={handlePointerMove}
          onPointerUp={(event) => finishGesture(event, true)}
          onPointerCancel={(event) => finishGesture(event, false)}
          onLostPointerCapture={(event) => finishGesture(event, false)}
        >
          <g filter="url(#clock-drop)">
            <path d="M330 114l6 21-1.6 28 2.3 66 4.6 22-5.1 26v51l5.7 24-2.9 10-9 8-9-8-2.9-10 5.7-24v-51l-5.1-26 4.6-22 2.3-66L324 135Z"
              fill="url(#clock-hand)" stroke="var(--metal-shadow)" strokeWidth="1.1"/>
            <path d="m330 118 .25 210m-5.2-89-3.05 12 5.5 15m8.45-27 3.05 12-5.5 15m-7.5 82-3 6 7 10 7-10-3-6"
              fill="none" stroke="var(--metal-highlight)" strokeOpacity=".74" strokeWidth=".72"/>
            <path d="m330 242 3.7 10-3.7 9-3.7-9Z" fill="#251e2c" stroke="var(--metal-highlight)" strokeWidth=".6"/>
            <circle cx="330" cy="353" r="4" fill="#241b26" stroke="var(--metal-highlight)" strokeWidth=".6"/>
          </g>
          <path className="clock__drag-zone" d="M330 129v224" strokeWidth="45" stroke="transparent" />
        </g>
        <Pivot />
      </svg>
      <div className="clock__hours" role="radiogroup" aria-label="Musical eras by hour"
        aria-describedby="clock-keyboard-help" onKeyDown={handleKeyDown}>
        {eras.map((era, index) => {
          const { x, y } = polar(252, (index + 1) * hourDegrees)
          return (
            <button
              key={era.id} type="button" role="radio" aria-checked={index === checked}
              aria-label={era.roman + ', ' + era.name + ', ' + era.year}
              tabIndex={index === checked ? 0 : -1}
              className="clock__hour"
              style={{ '--x': x / 6.6 + '%', '--y': y / 6.6 + '%' } as CSSProperties}
              ref={(element) => { hours.current[index] = element }}
              onClick={() => choose(index)}
            />
          )
        })}
      </div>
      <span id="clock-keyboard-help" className="sr-only">
        Use the arrow keys to move between eras. Home selects hour one and End selects hour twelve.
      </span>
    </div>
  )
}
