import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { ClockMotion } from '../../data/choreography'
import { hourDegrees } from '../../data/eras'
import type { FinaleRun } from './finaleMotion'

export function useFinale(motion: ClockMotion, selected: number) {
  const current = useRef<FinaleRun|null>(null)
  const entry = useRef<HTMLButtonElement>(null)
  const [run,setRun] = useState<FinaleRun|null>(null)
  const refocus = useRef(0)

  function update(next:FinaleRun|null) {
    current.current=next
    setRun(next)
  }

  function enter() {
    if(!current.current) update({era:selected,started:performance.now()})
  }

  function skip() {
    const active=current.current
    if(active && !active.ending && active.skippedAt===undefined) {
      update({...active,skippedAt:performance.now()})
    }
  }

  function end(outcome:'return'|'replay') {
    const active=current.current
    if(active && !active.ending) update({...active,ending:{outcome,at:performance.now()}})
  }

  const finish=useCallback((completed:FinaleRun)=>{
    if(current.current!==completed || !completed.ending) return
    motion.land((completed.era+1)*hourDegrees,false)
    if(completed.ending.outcome==='replay') {
      update({era:completed.era,started:performance.now()})
    } else {
      update(null)
      refocus.current=window.requestAnimationFrame(()=>entry.current?.focus({preventScroll:true}))
    }
  },[motion])

  useLayoutEffect(()=>()=>window.cancelAnimationFrame(refocus.current),[])
  return { run,current,entry,enter,skip,end,finish }
}
