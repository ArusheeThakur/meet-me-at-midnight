import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, RefObject } from 'react'
import { smooth } from '../../data/choreography'
import { discoveryColors } from '../../data/discoveries'
import { finaleAge, finaleSeconds } from './discoveryState'
import type { FinaleRun } from './discoveryState'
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
        {discoveryColors.map((color,i)=>{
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

export function FinaleOverlay({ run, root, reduced, onExit, onSkip }: {
  run: FinaleRun; root: RefObject<HTMLDivElement | null>; reduced: boolean;
  onExit: () => void; onSkip: () => void
}) {
  const panel=useRef<HTMLElement>(null)
  const close=useRef<HTMLButtonElement>(null)
  const [ready,setReady]=useState(reduced)

  useLayoutEffect(()=>{
    close.current?.focus()
  },[])
  useLayoutEffect(()=>{
    const page=root.current!
    const dialog=panel.current!
    let frame=0
    function paint(now:number){
      const age=reduced?finaleSeconds:finaleAge(run,now)
      const veil=smooth(.21,1.26,age)
      const pulse=smooth(0,.65,age)*(1-smooth(.69,1.87,age))
      const name=smooth(4.88,5.95,age)
      const verse=smooth(5.54,6.40,age)
      page.style.setProperty('--xiii-veil',String(veil))
      page.style.setProperty('--xiii-pivot',String(pulse))
      dialog.style.setProperty('--xiii-world',String(smooth(.65,1.47,age)))
      dialog.style.setProperty('--xiii-traces',String(smooth(1,2.31,age)*(1-smooth(4.94,6.1,age))))
      dialog.style.setProperty('--xiii-name',String(name))
      dialog.style.setProperty('--xiii-verse',String(verse))
      dialog.style.setProperty('--xiii-halo',String(smooth(4.81,5.45,age)*(1-smooth(6.03,7.25,age))))
      dialog.style.setProperty('--xiii-expanse',String(smooth(4.82,7.22,age)))
      if(age>=finaleSeconds) setReady(true)
      if(!reduced && age<8.12) frame=window.requestAnimationFrame(paint)
    }
    paint(performance.now())
    return ()=>{
      window.cancelAnimationFrame(frame)
      page.style.removeProperty('--xiii-veil')
      page.style.removeProperty('--xiii-pivot')
    }
  },[root,run,reduced])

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
    <section className="secret-finale" aria-label="The thirteenth hour" role="dialog" aria-modal="true"
      ref={panel} onKeyDown={navigate} data-ready={ready}>
      <div className="secret-finale__backdrop" aria-hidden="true"><FinaleEtching/></div>
      <div className="secret-finale__halo" aria-hidden="true"/>
      <header className="secret-finale__edge">
        <span>The thirteenth hour</span>
        <button type="button" ref={close} onClick={onExit}>Return to the eras</button>
      </header>
      <div className="secret-finale__type">
        <p className="secret-finale__numeral" aria-hidden="true">XIII</p>
        <p className="secret-finale__verse" aria-hidden={!ready}>Some things are worth losing track of time for.</p>
      </div>
      <footer className="secret-finale__foot">
        <small>An original fan-created ending</small>
        {!ready&&<button type="button" onClick={()=>{
          onSkip()
          close.current?.focus()
        }}>Skip to XIII</button>}
      </footer>
    </section>
  )
}
