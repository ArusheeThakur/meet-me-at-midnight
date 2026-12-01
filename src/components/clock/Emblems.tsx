import { useRef } from 'react'
import { eras, initialEraIndex } from '../../data/eras'
import type { Era } from '../../data/eras'
import { useLayerTransition } from '../../hooks/useLayerTransition'

function Illustration({ id }: { id: Era['id'] }) {
  switch (id) {
    case 'debut':
      return <>
        <path className="emblem__wash" d="M15 49c-6-7-4-16 3-18 4-1 8 2 11 0s0-7 6-11c4-3 9-1 12 3l13-13 3-1 3 4-17 18c2 6-1 11-6 13-4 2-7 0-10 3-7 8-13 9-18 2Z"/>
        <path d="m32 39 27-27m-16 8 5 5M23 42l5 4M59 10l4 4m0-6 2-2m-4 7 5-1"/>
        <circle cx="35" cy="33" r="4"/>
        <path d="M10 48c-3-6-5-10-9-13m6 9c-5 0-6-2-6-4m9 9c-2 4-4 5-7 5m43 3c5-2 8-6 11-11m-4 7c5-1 8-4 9-6m-7 3c-1-4 0-6 2-8"/>
      </>
    case 'fearless':
      return <>
        <path className="emblem__wash" d="M10 55V29l8-11 8 11v7h7V23l7-13 7 13v13h7v-7l8-11 8 11v26Z"/>
        <path d="M8 56h64M26 36l4-5 3 5m14 0 3-5 4 5M10 30h16m7-6h14m7 6h16M18 18v-7l7 2-7 2m22-5V2l8 3-8 2m22 11v-7l7 2-7 2M35 55V44a5 5 0 0 1 10 0v11M18 35v5m44-5v5m-22-14v7"/>
        <path d="M3 47v5m-2-2h4m72-5v5m-2-2h4"/>
      </>
    case 'speak-now':
      return <>
        <path d="M9 19c15-9 38-13 62-9M30 11c9 9 12 19 11 31-1 6-1 11-3 15m14-47c8 11 9 21 6 31M24 13c-3 6-7 10-14 11m34-15c2-4 6-6 11-6"/>
        <path className="emblem__wash" d="M37 24c-8 1-13-3-10-8 5-2 9 1 10 8Zm2 8c-8 4-12 1-11-4 3-4 7-3 11 4Zm1 8c-6 5-11 3-10-2 4-4 7-3 10 2Zm0 9c-5 5-9 3-8-1 2-3 6-4 8 1Zm0-18c1-8 5-11 8-7 1 5-3 8-8 7Zm1 9c2-8 7-9 9-6 1 5-4 7-9 6Zm-2 10c2-6 6-7 8-4 1 4-4 5-8 4Z"/>
        <path className="emblem__wash" d="M56 21c-6 2-10-1-8-5 4-3 7 0 8 5Zm2 8c-6 3-10 1-9-3 4-3 7-2 9 3Zm0 8c-5 3-8 2-7-2 3-3 7-2 7 2Zm0-12c2-6 6-9 8-5 1 4-4 7-8 5Zm1 9c2-6 6-7 8-4 0 4-4 6-8 4Z"/>
        <path d="M15 36q0 6 6 6-6 0-6 6 0-6-6-6 6 0 6-6Zm55 8v9m-4.5-4.5h9"/>
        <circle cx="24" cy="54" r=".85"/><circle cx="54" cy="54" r=".85"/>
      </>
    case 'red':
      return <>
        <path className="emblem__wash" d="M18 16c10-11 33-10 42 0 6 6 3 15-6 19l5 19-12 4-6-21h-7l-8 19-12-5 9-21c-8-4-11-9-5-14Z"/>
        <path d="M23 30c15 6 29 0 34-8M20 19c11 5 24 5 36-2m-32 6c-2-5 0-10 6-12m20 13c-2-4-3-8-2-12M25 33l-6 19m11-18-7 20m24-18 6 19M14 51l-2 6m6-5-2 7m7-4-2 6m27-4 2 6m3-7 2 6m4-8 2 5"/>
      </>
    case '1989':
      return <>
        <g transform="rotate(-9 40 31)">
          <rect className="emblem__wash" x="19" y="5" width="42" height="52" rx="1.5"/>
          <rect x="24" y="10" width="32" height="32" rx="1"/>
          <path d="M24 36h6v-6h5v4h4V24h4v12h5v-7h4v6h4m-14-11v-4M30 22c3-2 5-2 7 0 2-2 4-2 7-1M33 49h14"/>
        </g>
        <path d="M8 36v8m-4-4h8m58-22v9m-4-4h8m-8 26h8m-4-4v8"/>
      </>
    case 'reputation':
      return <>
        <path className="emblem__wash" d="M19 57c-12-2-10-14 3-14h27c12 0 13-7 4-9l-27-5c-14-3-14-15-2-20l15-5 13 3 4 5-13 5-13-2c-6 0-7 5-1 6l31 5c20 4 14 24-5 24H26c-9 0-10 3-7 7Z"/>
        <path d="m43 17 10 1 6-2 4 1m-10 1 4 2m-12-10 4 1m-30 6 5 1m-4 6 4-1m10 6 3-5m9 7 3-5m8 8 4-4m0 10 6 2m-12 2 2 6m-10-7v7m-12-7v7m-11-6 2 5"/>
      </>
    case 'lover':
      return <>
        <path className="emblem__wash" d="M14 32 40 8l26 24h-6v25H20V32Z"/>
        <path d="M11 33 40 6l29 27m-10-9v-9h7v15M40 13v44M20 40h40M31 57V45h8m8 12V45h7v12M26 30h8v7h-8zm19 0h9v7h-9z"/>
        <path d="M8 18c-6-3-2-8 0-4 3-4 7 1 0 4Zm63 27c-6-3-2-8 0-4 3-4 7 1 0 4Z"/>
      </>
    case 'folklore':
      return <>
        <path className="emblem__wash" d="M17 33 38 17l22 16v21H17Z"/>
        <path d="M12 35 38 15l27 20M49 22v-9h6v14M20 39h39m-39 5h39m-39 5h39M32 54V38h11v16m6-18h6v8h-6zM9 53V22m0 1-7 13h4l-5 9h13l-4-7m60 16V23m0 0-5 10h3l-6 12h15l-5-9h3Z"/>
        <path d="M7 57h65M53 8c-4-4 4-5 1-8"/>
      </>
    case 'evermore':
      return <>
        <path className="emblem__wash" d="M27 57c9-7 11-18 11-30-9 5-16 11-28 14 2-11 9-23 23-27 3-7 11-11 19-10-2 4-1 6-5 9 15 1 24 9 25 22-9-6-18-11-28-11 1 16 4 27 12 33Z"/>
        <path d="M37 54c5-10 4-18 5-35m0 1C30 21 22 27 18 43m23-23c13 3 19 11 22 25m-15-23c18 2 22 12 24 21M32 21C18 22 9 34 8 48m19-19c-5 6-6 11-6 18m33-18c4 6 4 13 5 19M23 57h36M9 18l3 3m56-8 2-3"/>
      </>
    case 'midnights':
      return <>
        <path className="emblem__wash emblem__moon" d="M49 4a25.7 25.7 0 1 0 20 37C49 48 29 26 49 4Z"/>
        <path d="M43 9a22 22 0 0 0 19 38M28 38l4 1m-1 7 4 1m-8-15 5 2M59 13v14m-7-7h14m-7-7 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>
        <path d="M11 27v10m-5-5h10m58-26v7m-3.5-3.5h7m-8 43v6m-3-3h6M20 12l1.5 1.5L20 15l-1.5-1.5Z"/>
        <circle cx="49" cy="55" r=".9"/><circle cx="72" cy="32" r=".9"/><circle cx="9" cy="50" r=".85"/>
      </>
    case 'poets':
      return <>
        <path className="emblem__wash" d="M28 8h25v24h9l9 17v7H9v-7l9-17h10Z"/>
        <path d="M24 32V16h4m25 0h4v16M13 48h54m-42-11h29m-20-23h13m-13 5h13m-13 5h9m-23 19h4m4 0h4m4 0h4m4 0h4m4 0h4m-27 9h22M15 26h50m-52 1h4m46 0h4"/>
        <path d="m62 13 6-3m-8-1 4-5M17 14l-6-2"/>
      </>
    case 'showgirl':
      return <>
        <path className="emblem__wash" d="M40 53C18 50 5 40 5 27c5-4 10-3 14 1C10 16 16 11 22 11c5 0 9 5 11 13C30 10 35 4 40 3c6 1 10 7 7 21 3-8 6-13 11-13 7 0 12 5 4 17 4-4 9-5 14-1 0 13-14 23-36 26Z"/>
        <path d="M40 6v47M21 14c3 18 11 26 19 39m18-39c-3 18-10 26-18 39M7 29c8 12 16 20 33 24m34-24c-8 12-16 20-34 24m-5-16 5 6 5-6m-9-10 4 6 4-6m-7-10 3 5 3-5m-9 40 6-4 6 4-6 4Z"/>
        <path d="M3 12v8m-3-4h6m70-5v8m-4-4h8"/>
      </>
  }
}

export function Emblems({ selected, reduced }: { selected: number; reduced: boolean }) {
  const layers = useRef<(SVGGElement | null)[]>([])
  useLayerTransition(layers, selected, reduced, 7)

  return (
    <g className="clock-emblems">
      {eras.map((era, index) => (
        <g key={era.id} className="swap-layer" data-initial={index === initialEraIndex}
          ref={(element) => { layers.current[index] = element }}>
          <g transform="translate(285 405) scale(1.125)" className="emblem">
            <Illustration id={era.id} />
          </g>
        </g>
      ))}
    </g>
  )
}
