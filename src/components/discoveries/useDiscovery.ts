import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { MouseEvent, RefObject } from 'react'
import type { ClockFrame, ClockMotion } from '../../data/choreography'
import { discoveries, discoveryByEra } from '../../data/discoveries'
import { DiscoveryStage, discoveryStorageKey, readDiscoveries, savedDiscoveries, storeDiscoveries } from './discoveryState'
import type { DiscoveryCue, FinaleRun } from './discoveryState'

function settledEra(frame:ClockFrame) {
  return frame.settled && frame.opening===undefined && frame.anticipation===undefined ? frame.to : null
}

export function useDiscovery(motion:ClockMotion, root:RefObject<HTMLDivElement | null>) {
  const [stage]=useState(()=>new DiscoveryStage())
  const [found,setFound]=useState(savedDiscoveries)
  const [era,setEra]=useState(()=>settledEra(motion.read()))
  const [note,setNote]=useState<DiscoveryCue|null>(null)
  const [visual,setVisual]=useState<DiscoveryCue|null>(null)
  const [finale,setFinale]=useState<FinaleRun|null>(null)
  const ids=useRef(found)
  const sequence=useRef(0)
  const timer=useRef(0)
  const focusFrame=useRef(0)
  const pivot=useRef<HTMLButtonElement>(null)
  const unlocked=found.size===discoveries.length

  useLayoutEffect(()=>{
    function update(frame:ClockFrame) {
      const next=settledEra(frame)
      setEra(next)
      if(stage.cue && (next===null || discoveryByEra.get(next)?.id!==stage.cue.discovery.id)){
        window.clearTimeout(timer.current)
        stage.record(null)
        setVisual(null)
        setNote(null)
      }
    }
    update(motion.read())
    return motion.subscribe(update)
  },[motion,stage])

  useEffect(()=>{
    function sync(event:StorageEvent){
      if(event.key!==discoveryStorageKey)return
      const incoming=readDiscoveries(event.newValue)
      const merged=new Set([...ids.current,...incoming])
      if(merged.size===ids.current.size)return
      ids.current=merged
      setFound(merged)
    }
    window.addEventListener('storage',sync)
    return ()=>{
      window.removeEventListener('storage',sync)
      window.clearTimeout(timer.current)
      window.cancelAnimationFrame(focusFrame.current)
    }
  },[])

  useEffect(()=>{
    if(!note||finale)return
    const escape=(event:KeyboardEvent)=>{
      if(event.key==='Escape')setNote(null)
    }
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[note,finale])

  function discover(event:MouseEvent<HTMLButtonElement>) {
    const index=settledEra(motion.read())
    const item=index===null?null:discoveryByEra.get(index)
    if(!root.current||!item||stage.finale||event.currentTarget.dataset.secret!==item.id)return
    const all=new Set([...savedDiscoveries(),...ids.current])
    const fresh=!all.has(item.id)
    all.add(item.id)
    if(all.size!==ids.current.size){
      ids.current=all
      storeDiscoveries(all)
      setFound(all)
    }
    const bounds=event.currentTarget.getBoundingClientRect()
    const world=root.current.getBoundingClientRect()
    const cue:DiscoveryCue={
      discovery:item,serial:++sequence.current,started:performance.now(),fresh,
      x:(bounds.left+bounds.width*.5-world.left)/world.width,
      y:(bounds.top+bounds.height*.5-world.top)/world.height,
    }
    stage.record(cue)
    setVisual(cue)
    setNote(cue)
    stage.paintStatic?.()
    window.clearTimeout(timer.current)
    timer.current=window.setTimeout(()=>{
      setVisual(null)
      stage.paintStatic?.()
    },item.seconds*1000)
  }

  function enter(){
    if(ids.current.size!==discoveries.length||settledEra(motion.read())===null||stage.finale)return
    window.clearTimeout(timer.current)
    stage.record(null)
    setVisual(null)
    setNote(null)
    const run={started:performance.now()}
    stage.play(run)
    setFinale(run)
    stage.paintStatic?.()
  }

  function skip(){
    if(!stage.finale||stage.finale.skippedAt!==undefined)return
    const run={...stage.finale,skippedAt:performance.now()}
    stage.play(run)
    setFinale(run)
  }

  function exit(){
    stage.play(null)
    setFinale(null)
    stage.paintStatic?.()
    focusFrame.current=window.requestAnimationFrame(()=>pivot.current?.focus())
  }

  function dismiss(){
    setNote(null)
    stage.target?.focus({preventScroll:true})
  }

  return {
    stage,found,unlocked,pivot,finale,note,visual,enter,skip,exit,discover,dismiss,
    item:era===null||finale?null:discoveryByEra.get(era),
    ready:era!==null&&!finale,
  }
}
