import { useLayoutEffect, useRef } from 'react'
import type { CSSProperties, MouseEvent, ReactNode, Ref } from 'react'
import { discoveryColors } from '../../data/discoveries'
import type { Discovery } from '../../data/discoveries'
import { eras, hourDegrees } from '../../data/eras'
import { polar } from '../../data/geometry'
import type { DiscoveryCue, DiscoveryStage } from './discoveryState'
import './discoveries.css'

export function RimGems({ found, ids, unlocked }: {
  found: ReadonlySet<string>; ids: readonly string[]; unlocked: boolean
}) {
  return (
    <g className="secret-gems" aria-hidden="true">
      {ids.map((id, index) => {
        const { x,y }=polar(300,(index+1)*hourDegrees+9)
        return (
          <g key={id} transform={`translate(${x} ${y}) rotate(${(index+1)*hourDegrees+9})`}
            data-found={found.has(id)} data-complete={unlocked} data-hour={eras[index].roman}
            style={{'--gem-color':discoveryColors[index],'--gem-delay':index*.065+'s'} as CSSProperties}>
            <path className="secret-gems__socket" d="M0-5 3.8 0 0 5-3.8 0Z"/>
            <g className="secret-gems__stone">
              <path d="M0-4 3 0 0 4-3 0Z"/>
              <path className="secret-gems__facet" d="M0-4 3 0H0l-3 0Z"/>
            </g>
          </g>
        )
      })}
    </g>
  )
}

function Glyph({ item }: { item: Discovery }) {
  let inside: ReactNode
  switch (item.object) {
    case 'number': inside=<><path d="M8 30V14l12-6 12 6v16M12 13v18m16-18v18" opacity=".58"/><text x="20" y="25">13</text></>;break
    case 'jewel': inside=<><path className="secret-jewel-fill" d="M20 4 33 12v16l-13 8-13-8V12Z"/><path d="m20 4 7 10v12l-7 10-7-10V14L20 4m-13 8 6 2m14 0 6-2m-6 14 6 2m-20-2-6 2" opacity=".72"/><text x="20" y="24">III</text></>;break
    case 'time': inside=<><path d="M5 14 20 11l15 3v12l-15 3-15-3Z" opacity=".68"/><text x="20" y="24">10:00</text></>;break
    case 'plane': return <img className="secret-target__plane" alt="" src={import.meta.env.BASE_URL+'assets/eras/1989/paper-airplane.webp'} />
    case 'glass': inside=<><path className="secret-glass-fill" d="M12 5c1 8 2 16 8 18 6-2 7-10 8-18Z"/><path d="M12 5c1 8 2 16 8 18 6-2 7-10 8-18M12 5c2-2 14-2 16 0s-14 2-16 0Zm8 18v11m-8 2c1-3 15-3 16 0 1 2-17 2-16 0ZM14 11c2 2 10 2 12 0m-10 1 1 6m6-1v-2"/><circle cx="20" cy="10" r="1" fill="currentColor"/></>;break
    case 'door': inside=<><path className="secret-door-light" d="M10 34V12Q20 1 30 12v22Z"/><path d="M8 35V12Q20-1 32 12v23M6 35h28"/><g className="secret-door-panel"><path d="M11 34V12q9-9 18 0v22Z"/><path d="M14 17v-4q6-5 12 0v4Zm0 4h12v10H14Z" opacity=".65"/><circle cx="24" cy="21" r="1.1" fill="#ffdf9e"/></g></>;break
    case 'paper': inside=<><path className="secret-paper-fill" d="m10 9 16-3 5 23-16 4Z"/><text x="20" y="23">2</text></>;break
    case 'eye': inside=<path d="M8 20q12-10 24 0-12 10-24 0Zm12-5v10" />;break
    case 'mirror': inside=<><path d="M20 1v8"/><circle cx="20" cy="21" r="12"/><ellipse cx="20" cy="21" rx="6" ry="12"/><path d="M9 18h22m-22 6h22"/></>;break
    case 'gem': inside=<><path d="m20 5 12 7 1 12-13 11L7 24l1-12Z"/><path d="m8 12 12 23 12-23H8l25 12H7Z"/></>;break
    case 'butterfly': return <img className="secret-target__butterfly" alt="" src={import.meta.env.BASE_URL+'assets/eras/debut/blue-green-butterfly.webp'} />
    case 'bubble': return <span className="secret-bubble"><svg viewBox="0 0 40 40" fill="none"><path d="M20 26c-11-6-9-13-3-12 2 0 3 2 3 2s1-2 3-2c6-1 8 6-3 12Z" stroke="currentColor" strokeWidth="1.1"/></svg></span>
  }
  return <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.02">{inside}</svg>
}

export function SecretTarget({ item, stage, cue, onDiscover }: {
  item: Discovery
  stage: DiscoveryStage
  cue: DiscoveryCue | null
  onDiscover: (event: MouseEvent<HTMLButtonElement>) => void
}) {
  const target=useRef<HTMLButtonElement>(null)
  useLayoutEffect(()=>{
    const detach=stage.attach(item,target.current!)
    stage.paintStatic?.()
    return detach
  },[stage,item])
  const active=cue?.discovery.id===item.id
  return (
    <button className="secret-target" data-secret={item.id} data-object={item.object} data-marker="true"
      data-ink={active} type="button" ref={target} onClick={onDiscover} aria-label={item.label}
      style={{
        '--secret-color':item.accent,
        '--secret-desktop-x':item.desktop[0]+'%', '--secret-desktop-y':item.desktop[1]+'%',
        '--secret-mobile-x':item.mobile[0]+'%', '--secret-mobile-y':item.mobile[1]+'%',
      } as CSSProperties}>
      <span className="secret-target__glow" aria-hidden="true"/>
      <span className="secret-target__glyph" aria-hidden="true" key={active?cue.serial:0}><Glyph item={item}/></span>
    </button>
  )
}

export function SecretNote({ cue, dismiss }: { cue: DiscoveryCue; dismiss: () => void }) {
  const { discovery, fresh }=cue
  return (
    <aside key={cue.serial} className="secret-note" data-side={cue.x<.5?'right':'left'} style={{'--secret-color':discovery.accent} as CSSProperties}
      aria-label="Discovery annotation">
      <div role="status" aria-atomic="true">
        <p className="secret-note__kind">{discovery.reference} <span>·</span> {fresh ? 'Recorded' : 'Rediscovered'}</p>
        <p className="secret-note__title">{discovery.title}</p>
        <p className="secret-note__explanation">{discovery.explanation}</p>
        {discovery.object==='butterfly'&&<span className="sr-only">The butterfly’s message reads “Follow the small lights.”</span>}
      </div>
      <button type="button" className="secret-note__close" aria-label="Dismiss discovery" onClick={dismiss}>×</button>
    </aside>
  )
}

export function SecretPivot({ unlocked, enter, buttonRef, ready }: {
  unlocked: boolean; enter: () => void; buttonRef: Ref<HTMLButtonElement>; ready: boolean
}) {
  if (!unlocked) return null
  return (
    <>
      <span className="secret-pivot" aria-hidden="true"/>
      <button className="secret-hour-button" type="button" onClick={enter} ref={buttonRef}
        aria-label="Enter the thirteenth hour" disabled={!ready}>
        <span>XIII</span>
      </button>
    </>
  )
}
