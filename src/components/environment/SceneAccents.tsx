import type { CSSProperties } from 'react'

export function SceneAccents({ era }: { era: string }) {
  if (era === 'midnights') {
    return (
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="scene-map">
        <g fill="none" stroke="#cfb8fa" strokeWidth=".8">
          <ellipse cx="720" cy="411" rx="670" ry="307" transform="rotate(-16 720 411)" strokeDasharray="2 7"/>
          <ellipse cx="720" cy="411" rx="627" ry="337" transform="rotate(19 720 411)" opacity=".43"/>
          <path className="scene-map__constellations" pathLength="1"
            d="m74 271 38-41 48 27 57-85 51 20 34-68 42 21m713-11 42 17 25-79 62 52 45-22 55 40 61-39m-1248 496 65-61 44 10 53-50m847 63 59-76 44 19 48-36 97 49"/>
          <path d="M85 272l189-103m807-15 204 12M121 636l143-74m835 88 187-65" opacity=".37" strokeDasharray="2 5"/>
        </g>
        <g fill="#e7d9ff" className="scene-map__stars">
          {[[74,271],[112,230],[160,257],[217,172],[268,192],[302,124],[344,145],[1057,134],[1099,151],[1124,72],[1186,124],[1231,102],[1286,142],[1347,103]].map(([x,y], index) => (
            <circle key={x} style={{ '--ignite': (index % 7) * .09 } as CSSProperties} cx={x} cy={y} r={index % 4 === 0 ? 2.2 : 1.2} />
          ))}
        </g>
      </svg>
    )
  }

  return null
}
