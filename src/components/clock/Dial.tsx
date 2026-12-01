import { useRef } from 'react'
import { eras, hourDegrees, initialEraIndex } from '../../data/eras'
import { polar, seededRandom } from '../../data/geometry'
import { useLayerTransition } from '../../hooks/useLayerTransition'
import type { Era } from '../../data/eras'

const engravings: Record<Era['engraving'], string> = {
  botanical: 'M-18 0Q0-12 18 0M-12-4q0-8 8-7q0 6-8 7m10-3q3-8 11-5q-3 5-11 5m-15 7q6 6 11 3q-3-5-11-3m18-5q3 8 10 7q-2-7-10-7',
  vine: 'M-21 0c12 11 24-12 40-1M-15 3c9-14 20-11 29-5M-13-4c-7-5-8 3-3 3m29 4c8 5 9-3 4-3M-4 2l4-6 4 6-4 3Z',
  floral: 'M-21 0q9-10 21 0 12-10 21 0M0-3c-10-12 10-12 0 0-12-7-12 6 0 2 12 4 12-9 0-2m0 3v7m-5-3 5 3 5-3',
  leaves: 'M-18 5 18-5M-10 3l-6-4 2-2-3-5 5 2 2-4 3 5 4-1-2 5m11 1 6 4-2 2 3 4-5-1-2 4-3-5-4 1 2-5',
  deco: 'M-22 3h44M-19 0h5v-3h5v-3h5l4-5 4 5h5v3h5v3h5M-8 1l8-7 8 7m-11 0 3-3 3 3',
  scales: 'M-22-3q4 8 8 0 4 8 8 0 4 8 8 0 4 8 8 0 4 8 8 0m-36 4q4 8 8 0 4 8 8 0 4 8 8 0 4 8 8 0 4 8 8 0',
  iridescent: 'M-19 1q9-8 19 0 10-8 19 0M0-9l3 7 7 3-7 2-3 7-3-7-7-2 7-3Z M-15-7v4m-2-2h4m28-2v4m-2-2h4',
  woodland: 'M-20 5h40M-12 4V-7m0 0-6 8h12Zm23 11V-7m0 0-6 8h12ZM0 3V-10m0 0-7 9H7Z',
  ivy: 'M-20 0Q-8 9 0-2T20 0M-9 1c-2-7-8-9-10-7 0 5 5 7 10 7m10-4c-2-7 1-10 6-10 3 4 0 9-6 10m7-1c2 6 7 7 10 5-1-4-4-5-10-5',
  astral: 'M-21 1h12m18 0h12M0-9l3 7 7 3-7 2-3 7-3-7-7-2 7-3Z M-15-3v8m30-8v8',
  literary: 'M-22 4q8-5 22 1 14-6 22-1M-19 1v-8Q-8-8 0-2 8-8 19-7v8Q8-2 0 4-8-2-19 1ZM0-2v6',
  theatre: 'M-22 3h44M0 4-19-2l2-4L0 4-13-8l4-3L0 4-5-11l5-2 5 2L0 4 9-11l4 3L0 4 17-6l2 4Z',
}

function marks(count: number, outside: number, inner: (index: number) => number | false) {
  return Array.from({ length: count }, (_, index) => {
    const radius = inner(index)
    if (radius === false) return ''
    const angle = index * 360 / count
    const start = polar(outside, angle)
    const end = polar(radius, angle)
    return 'M' + start.x.toFixed(2) + ' ' + start.y.toFixed(2) +
      'L' + end.x.toFixed(2) + ' ' + end.y.toFixed(2)
  }).join('')
}

const grooves = marks(360, 302, (index) => index % 5 === 0 ? 295 : 298)
const fineTicks = marks(120, 279, (index) => index % 5 === 0 ? false : 275)
const majorTicks = marks(120, 280, (index) => index % 10 === 0 ? 266 : index % 5 === 0 ? 273 : false)
const innerTicks = marks(144, 210, (index) => index % 6 === 0 ? 202 : 207)
const around = Array.from({ length: 12 }, (_, index) => index * hourDegrees)
const random = seededRandom(2108)
const dialStars = Array.from({ length: 63 }, (_, index) => ({
  ...polar(159 * Math.sqrt(random()), random() * 360),
  r: index % 12 === 0 ? 1.8 : 0.35 + random() * 0.8,
  opacity: 0.14 + 0.55 * random(),
}))

function ClockMetals() {
  return (
    <defs>
      <linearGradient id="clock-rim" x1="12%" y1="2%" x2="92%" y2="94%">
        <stop offset="0" stopColor="var(--metal-shadow)" />
        <stop offset=".12" stopColor="var(--metal-highlight)" />
        <stop offset=".31" stopColor="var(--metal-brass)" />
        <stop offset=".51" stopColor="var(--metal-shadow)" />
        <stop offset=".67" stopColor="var(--metal-highlight)" />
        <stop offset=".82" stopColor="var(--metal-brass)" />
        <stop offset="1" stopColor="var(--metal-shadow)" />
      </linearGradient>
      <linearGradient id="clock-bevel" x1="5%" y1="0%" x2="85%" y2="100%">
        <stop stopColor="var(--metal-shadow)" />
        <stop offset=".28" stopColor="var(--metal-brass)" />
        <stop offset=".51" stopColor="#100e15" />
        <stop offset=".7" stopColor="var(--metal-brass)" />
        <stop offset="1" stopColor="var(--metal-shadow)" />
      </linearGradient>
      <radialGradient id="clock-dial" cx=".46" cy=".39" r=".68">
        <stop stopColor="var(--dial-light)" />
        <stop offset=".74" stopColor="var(--dial-dark)" />
        <stop offset="1" stopColor="#080911" />
      </radialGradient>
      <radialGradient id="clock-well" cx=".43" cy=".31" r=".73">
        <stop stopColor="var(--dial-light)" />
        <stop offset=".79" stopColor="var(--dial-dark)" />
        <stop offset="1" stopColor="#090a13" />
      </radialGradient>
      <linearGradient id="clock-hand" x1="0" x2="1" y1=".22" y2=".29">
        <stop stopColor="var(--metal-shadow)" />
        <stop offset=".22" stopColor="var(--metal-brass)" />
        <stop offset=".49" stopColor="var(--metal-highlight)" />
        <stop offset=".53" stopColor="#fff0cc" />
        <stop offset=".7" stopColor="var(--metal-brass)" />
        <stop offset="1" stopColor="var(--metal-shadow)" />
      </linearGradient>
      <radialGradient id="clock-pin" cx=".36" cy=".32" r=".65">
        <stop stopColor="#ffedc3"/>
        <stop offset=".42" stopColor="var(--metal-highlight)"/>
        <stop offset=".7" stopColor="var(--metal-brass)"/>
        <stop offset="1" stopColor="var(--metal-shadow)"/>
      </radialGradient>
      <pattern id="clock-grain" width="8" height="6" patternUnits="userSpaceOnUse">
        <path d="M0 1h3m1 3h3M2 5h2" stroke="#ffeec5" strokeOpacity=".13" strokeWidth=".45" />
        <path d="M4 2h3M0 5h1" stroke="#010107" strokeOpacity=".25" strokeWidth=".5" />
      </pattern>
      <filter id="clock-drop" x="-30%" y="-30%" width="160%" height="165%">
        <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#020209" floodOpacity=".86" />
      </filter>
      <mask id="clock-shine-mask">
        <circle cx="330" cy="330" r="311" fill="white"/>
        <circle cx="330" cy="330" r="185" fill="black"/>
      </mask>
    </defs>
  )
}

function Engravings({ selected, reduced }: { selected: number; reduced: boolean }) {
  const layers = useRef<(SVGGElement | null)[]>([])
  useLayerTransition(layers, selected, reduced)
  return (
    <g className="clock__engravings">
      {eras.map((era, index) => (
        <g key={era.id} className="swap-layer" data-initial={index === initialEraIndex}
          ref={(element) => { layers.current[index] = element }}>
          <defs><path id={'clock-engraving-' + era.id} d={engravings[era.engraving]} /></defs>
          {around.map((angle) => (
            <use key={angle} href={'#clock-engraving-' + era.id}
              transform={'rotate(' + (angle + 15) + ' 330 330) translate(330 145)'} />
          ))}
        </g>
      ))}
    </g>
  )
}

export function Dial({ selected, indicated, reduced }: {
  selected: number
  indicated: number
  reduced: boolean
}) {
  return (
    <>
      <ClockMetals />
      <g fill="none" className="clock__housing">
        <circle cx="330" cy="332.5" r="315" fill="#07070d" stroke="#02040a" strokeWidth="3"/>
        <circle cx="330" cy="330" r="314" fill="url(#clock-bevel)" stroke="var(--metal-shadow)" strokeWidth="1.5"/>
        <circle cx="330" cy="330" r="312" stroke="url(#clock-rim)" strokeWidth="1.6"/>
        <circle cx="330" cy="330" r="308.5" stroke="url(#clock-rim)" strokeWidth="4"/>
        <circle cx="330" cy="330" r="304.5" stroke="#070811" strokeWidth="2.3"/>
        <circle cx="330" cy="330" r="300" stroke="url(#clock-rim)" strokeWidth="7"/>
        <path d={grooves} stroke="#191316" strokeWidth=".65" opacity=".76" />
        <circle cx="330" cy="330" r="295.5" stroke="var(--metal-highlight)" strokeOpacity=".63" strokeWidth=".8"/>
        <circle cx="330" cy="330" r="292.5" fill="url(#clock-dial)" stroke="var(--metal-shadow)" strokeWidth="3.5"/>
        <circle cx="330" cy="330" r="289" stroke="url(#clock-rim)" strokeWidth="1.1"/>
        <circle cx="330" cy="330" r="284" stroke="var(--metal-brass)" strokeOpacity=".54" strokeWidth=".8"/>
        <circle cx="330" cy="330" r="275.5" stroke="var(--metal-brass)" strokeOpacity=".16" strokeWidth="3"/>
        <path d={fineTicks} stroke="var(--metal-highlight)" strokeWidth=".72" opacity=".53" />
        <path d={majorTicks} stroke="var(--metal-highlight)" strokeWidth="1.1" opacity=".7" />
        <circle cx="330" cy="330" r="231.5" stroke="var(--metal-shadow)" strokeWidth="4"/>
        <circle cx="330" cy="330" r="229" stroke="url(#clock-rim)" strokeWidth="1.2"/>
        <circle cx="330" cy="330" r="226" stroke="var(--metal-brass)" strokeOpacity=".52" strokeWidth=".55"/>
        <circle cx="330" cy="330" r="216" stroke="var(--metal-brass)" strokeOpacity=".38" strokeWidth=".8"/>
        <circle cx="330" cy="330" r="213" stroke="url(#clock-rim)" strokeWidth="1.1"/>
        <path d={innerTicks} stroke="var(--metal-highlight)" strokeWidth=".63" opacity=".48" />
        <circle cx="330" cy="330" r="197.5" stroke="var(--metal-brass)" strokeOpacity=".44" strokeWidth=".65"/>
        <circle cx="330" cy="330" r="171.5" stroke="var(--metal-brass)" strokeOpacity=".39" strokeWidth=".65"/>
        <circle cx="330" cy="330" r="168" fill="url(#clock-well)" stroke="#070810" strokeWidth="3.5"/>
        <circle cx="330" cy="330" r="167" stroke="url(#clock-rim)" strokeWidth="1.25"/>
        <circle cx="330" cy="330" r="161" stroke="var(--metal-brass)" strokeOpacity=".44" strokeWidth=".65"/>
        <circle cx="330" cy="330" r="314" fill="url(#clock-grain)" mask="url(#clock-shine-mask)"/>
      </g>
      <Engravings selected={selected} reduced={reduced} />
      <g className="clock__map" fill="none">
        <circle cx="330" cy="330" r="129" strokeDasharray="1 5"/>
        <circle cx="330" cy="330" r="145" opacity=".5"/>
        <ellipse cx="330" cy="330" rx="150" ry="92" transform="rotate(-26 330 330)"/>
        <ellipse cx="330" cy="330" rx="150" ry="92" transform="rotate(26 330 330)"/>
        <ellipse cx="330" cy="330" rx="66" ry="159" transform="rotate(36 330 330)" opacity=".47"/>
        <path d="M171 330H489M330 171v318M218 442l224-224M218 218l224 224" opacity=".52" strokeDasharray="2 4"/>
        <path d="m236 277 27-20 30 16 17-24 28-7 17 18m31-33 26 37 30 15 12 24m-223 14-19 33 32 26 42-11m87 18 18 20 33-8 14-27"
          stroke="var(--metal-highlight)" strokeOpacity=".48" />
        <path d="M330 184v36m-18-18h36m-18-15 5 10 10 5-10 5-5 10-5-10-10-5 10-5Z" opacity=".78"/>
        <path d="m330 473 4 5-4 5-4-5ZM183 330l5-4 5 4-5 4Zm284 0 5-4 5 4-5 4Z"/>
        {[[236,277],[263,257],[293,273],[310,249],[338,242],[355,260],[386,227],[412,264],[442,279],[454,303],[231,317],[212,350],[244,376],[286,365],[373,383],[391,403],[424,395],[438,368]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="1.5" fill="var(--metal-highlight)" stroke="none" opacity=".78"/>
        ))}
        {dialStars.map(({ x, y, r, opacity }, index) => (
          <circle key={index} cx={x} cy={y} r={r} opacity={opacity} fill="var(--metal-highlight)" stroke="none"/>
        ))}
      </g>
      <g aria-hidden="true">
        {around.map((angle) => (
          <g key={angle} transform={'rotate(' + (angle + 15) + ' 330 330)'} fill="none">
            <path d="M330 75l3 4-3 4-3-4Z" stroke="var(--metal-brass)" strokeWidth=".85" opacity=".78"/>
            <path d="M327 109q3-6 6 0-3 5-6 0Z" stroke="var(--metal-brass)" strokeWidth=".7" opacity=".6"/>
          </g>
        ))}
      </g>
      <g className="clock__numerals">
        {eras.map((era, index) => {
          const { x, y } = polar(252, (index + 1) * hourDegrees)
          return (
            <g className="clock__hour-label" data-indicated={index === indicated} key={era.id}>
              <path className="clock__active-marker" d="M330 108l3.7 4.2-3.7 4.2-3.7-4.2Z"
                transform={'rotate(' + (index + 1) * hourDegrees + ' 330 330)'} />
              <text x={x} y={y} dy=".33em" textAnchor="middle">{era.roman}</text>
            </g>
          )
        })}
      </g>
      <g aria-hidden="true">
        {[0, 90, 180, 270].map((angle) => (
          <g transform={'rotate(' + angle + ' 330 330)'} key={angle}>
            <circle cx="330" cy="39" r="3.4" fill="url(#clock-pin)" stroke="#181119" strokeWidth=".9"/>
            <path d="M328.2 39h3.6" stroke="var(--metal-shadow)" strokeWidth=".8"/>
          </g>
        ))}
      </g>
    </>
  )
}

export function Pivot() {
  return (
    <g filter="url(#clock-drop)" className="clock__pivot">
      <path d="m330 310 5 11 11-7-4 13 11 3-11 4 4 12-11-6-5 11-5-11-11 6 4-12-11-4 11-3-4-13 11 7Z"
        fill="url(#clock-rim)" stroke="var(--metal-highlight)" strokeOpacity=".64" strokeWidth=".7"/>
      <circle cx="330" cy="330" r="12.7" fill="#221921" stroke="var(--metal-shadow)" strokeWidth="1"/>
      <circle cx="330" cy="330" r="10.5" fill="url(#clock-pin)" stroke="var(--metal-brass)" strokeWidth=".8"/>
      <circle cx="330" cy="330" r="6.1" fill="none" stroke="var(--metal-shadow)" strokeWidth=".65"/>
      <circle cx="330" cy="330" r="2.5" fill="#311e26" stroke="#f4d9a0" strokeWidth=".65"/>
    </g>
  )
}
