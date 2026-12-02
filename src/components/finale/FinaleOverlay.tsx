import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, RefObject } from 'react'
import { shortestDelta, smooth } from '../../data/choreography'
import type { ClockMotion } from '../../data/choreography'
import { hourDegrees } from '../../data/eras'
import { eraLights, finaleSeconds, finaleTitle, sampleFinale } from './finaleMotion'
import type { FinaleRun } from './finaleMotion'
import './finale.css'

const orbits = [108,142,186,226,272,332]
const traceColors = ['#c3a0e6','#edce8c','#a8a8db','#ebad94','#b0dcd9','#ead9bd']

function FinaleEtching() {
  return (
    <svg className="secret-finale__fallback" viewBox="0 0 760 760" aria-hidden="true">
      <defs>
        <radialGradient id="xiii-radiance">
          <stop stopColor="#ffe8bd" stopOpacity=".52"/>
          <stop offset=".28" stopColor="#b996dc" stopOpacity=".12"/>
          <stop offset="1" stopColor="#141121" stopOpacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="380" cy="380" r="350" fill="url(#xiii-radiance)"/>
      <g fill="none" className="secret-finale__etching">
        {orbits.map((r,i)=>(
          <g key={r} style={{'--orbit-turn':(i%2?-1:1)*(i+1)*15+'deg','--orbit-delay':i*.43+'s'} as CSSProperties}>
            <ellipse cx="380" cy="380" rx={r} ry={r*(.45+i*.073)} stroke={traceColors[i]} strokeWidth={i%3===1?2:1}/>
            <ellipse cx="380" cy="380" rx={r+9} ry={r*(.45+i*.073)+5} stroke={traceColors[i]}
              strokeWidth=".8" strokeDasharray="1.7 4.8" opacity=".64"/>
          </g>
        ))}
      </g>
      <g className="secret-finale__flares">
        {eraLights.map((color,i)=>{
          const t=i/12*Math.PI*2
          const next=t+.91
          const radius=i%2===0?274:206
          return <g key={color} fill="none" stroke={color}>
            <path d={`M${380+Math.cos(t)*radius} ${380+Math.sin(t)*radius} Q ${380+Math.cos(t+.48)*180} ${380+Math.sin(t+.48)*180} ${380+Math.cos(next)*61} ${380+Math.sin(next)*61}`}
              strokeWidth="1.2" opacity=".38"/>
            <circle cx={380+Math.cos(t)*radius} cy={380+Math.sin(t)*radius} r={i%3===0?3:1.5} fill={color}/>
          </g>
        })}
      </g>
    </svg>
  )
}

export function FinaleEntry({ enter, entry }: { enter: () => void; entry: RefObject<HTMLButtonElement|null> }) {
  return (
    <button type="button" className="finale-entry" ref={entry} onClick={enter}>
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="8.8" stroke="currentColor" strokeWidth=".65" strokeDasharray="1 1.4"/>
        <path d="M12 1.8q0 10.2 10.2 10.2Q12 12 12 22.2 12 12 1.8 12 12 12 12 1.8Z"
          stroke="currentColor" strokeWidth=".8"/>
        <circle cx="12" cy="12" r="1.28" fill="currentColor"/>
      </svg>
      <span>Enter the Thirteenth Hour</span>
    </button>
  )
}

export function FinaleClockLight() {
  return (
    <svg className="finale-clock-light" viewBox="0 0 660 660" aria-hidden="true" fill="none">
      <g transform="rotate(-90 330 330)">
        {[88,161,226,301].map((radius,i)=> <circle key={radius} cx="330" cy="330" r={radius}
          pathLength="1" style={{'--ring-order':i} as CSSProperties}/>)}
      </g>
    </svg>
  )
}

export function FinaleOverlay({ run, root, motion, reduced, onExit, onReplay, onSkip, onFinish }: {
  run: FinaleRun; root: RefObject<HTMLDivElement | null>; motion: ClockMotion; reduced: boolean;
  onExit: () => void; onReplay: () => void; onSkip: () => void; onFinish: (run: FinaleRun) => void
}) {
  const panel=useRef<HTMLElement>(null)
  const close=useRef<HTMLButtonElement>(null)
  const [ready,setReady]=useState(reduced)

  useLayoutEffect(()=>{
    close.current?.focus({preventScroll:true})
  },[])
  useLayoutEffect(()=>{
    const page=root.current!
    const dialog=panel.current!
    const rootProperties=['--finale-veil','--finale-pivot','--finale-hand','--finale-rings','--finale-alpha']
    let frame=0
    let previousProgress=-1
    function paint(now:number){
      const {age,exit,veil,fade,returnProgress,finished}=sampleFinale(run,now,reduced)
      const pulse=smooth(.14,.81,age)*(1-smooth(.92,1.99,age))*(1-fade)
      const swing=smooth(.28,1.57,age)*(1-returnProgress)
      const angular=shortestDelta(360,(run.era+1)*hourDegrees)
      page.style.setProperty('--finale-veil',String(veil))
      page.style.setProperty('--finale-pivot',String(pulse))
      page.style.setProperty('--finale-hand',(reduced?0:swing*(angular*.39+23))+'deg')
      page.style.setProperty('--finale-rings',String(smooth(.28,1.32,age)*(1-fade)))
      page.style.setProperty('--finale-alpha',String(1-fade))

      const world=reduced?1:smooth(.68,1.71,age)
      const inscription=reduced?1:smooth(5.02,6.69,age)
      dialog.style.setProperty('--finale-world',String(world*(1-fade)))
      dialog.style.setProperty('--finale-traces',String(smooth(1.62,3.29,age)*(1-smooth(5.19,6.44,age))))
      dialog.style.setProperty('--finale-inscribe',String(inscription))
      dialog.style.setProperty('--finale-verse',String(smooth(6.17,finaleSeconds,age)))
      dialog.style.setProperty('--finale-halo',String(smooth(5.1,5.94,age)*(1-smooth(6.77,7.95,age))))
      dialog.style.setProperty('--finale-expanse',String(smooth(5.1,8.02,age)))

      const progress=run.ending?1-exit*(1-returnProgress):exit
      if(progress!==previousProgress) {
        motion.stageFinale(run.era,run.ending?'enter':'exit',progress)
        previousProgress=progress
      }
      if(age>=finaleSeconds) setReady(true)
      if(finished) onFinish(run)
      else if(!reduced && (run.ending || age<8.35)) frame=window.requestAnimationFrame(paint)
    }
    paint(performance.now())
    return ()=>{
      window.cancelAnimationFrame(frame)
      for(const property of rootProperties)page.style.removeProperty(property)
    }
  },[root,run,reduced,motion,onFinish])

  function navigate(event:KeyboardEvent<HTMLElement>){
    if(event.key==='Escape') { event.preventDefault(); onExit(); return }
    if(event.key!=='Tab') return
    const items=panel.current?.querySelectorAll('button')
    if(!items?.length) return
    const first=items[0],last=items[items.length-1]
    if((event.shiftKey&&document.activeElement===first)||(!event.shiftKey&&document.activeElement===last)){
      event.preventDefault()
      ;(event.shiftKey?last:first).focus()
    }
  }
  return (
    <section className="secret-finale" aria-label={finaleTitle} role="dialog" aria-modal="true"
      ref={panel} onKeyDown={navigate} data-ready={ready}>
      <div className="secret-finale__backdrop" aria-hidden="true"><FinaleEtching/></div>
      <div className="secret-finale__halo" aria-hidden="true"/>
      <header className="secret-finale__edge">
        <span>The thirteenth hour</span>
        <button type="button" ref={close} onClick={onExit}>Return to the eras</button>
      </header>
      <div className="secret-finale__type">
        <div className="secret-finale__numeral" aria-hidden="true">
          {Array.from('XIII',(glyph,index)=><span key={index} style={{'--letter-order':index} as CSSProperties}>{glyph}</span>)}
        </div>
        <h2 className="secret-finale__title" aria-hidden={!ready}>{finaleTitle}</h2>
        <p className="secret-finale__verse" aria-hidden={!ready}>Some things are worth losing track of time for.</p>
      </div>
      <footer className="secret-finale__foot">
        <small>An original fan-created ending</small>
        {ready?<button type="button" onClick={onReplay}>Replay</button>
          :<button type="button" onClick={()=>{
            onSkip()
            close.current?.focus({preventScroll:true})
          }}>Skip sequence</button>}
      </footer>
    </section>
  )
}
