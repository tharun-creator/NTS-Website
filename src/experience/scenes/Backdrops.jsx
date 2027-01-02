// Four drawn scenes that sit behind the bottles and follow the story in the
// cards: Goa at sunset, the bottling line, the warehouse, then a lit stage.
import React from 'react'

const ORANGE = '#E9542E'
const BLACK = '#030303'
const GREY = '#A7A7A7'

// Wide screens see it all; narrow ones see the middle.
function Scene({ children }) {
  return (
    <svg data-scene viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
      {children}
    </svg>
  )
}

const Depth = ({ by, children }) => (
  <g data-depth style={{ '--depth': by }}>
    {children}
  </g>
)

const Glow = ({ id, colour, opacity = 1 }) => (
  <radialGradient id={id}>
    <stop offset="0" stopColor={colour} stopOpacity={opacity} />
    <stop offset="1" stopColor={colour} stopOpacity="0" />
  </radialGradient>
)

const Fade = ({ id, stops }) => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
    {stops.map(([offset, colour, opacity = 1]) => (
      <stop key={offset} offset={offset} stopColor={colour} stopOpacity={opacity} />
    ))}
  </linearGradient>
)

const FROND = 'M0 0 C 40 -46 104 -54 168 -16 C 112 -26 70 -14 34 10 Z'

function Palm({ x, y, size, lean = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size * lean} ${size})`} fill={BLACK}>
      <path d="M-12 300 C -6 190 4 96 -4 0 L 10 -2 C 24 96 20 200 20 300 Z" />
      {[-8, 34, 82, 142, 190, 232, 300].map((turn) => (
        <path key={turn} d={FROND} transform={`rotate(${turn})`} />
      ))}
      <circle cx="-6" cy="10" r="13" />
      <circle cx="14" cy="8" r="12" />
    </g>
  )
}

function Goa() {
  return (
    <Scene>
      <defs>
        <Fade id="bd-sky" stops={[[0, '#2a0d08'], [0.45, '#8f2f16'], [0.68, ORANGE], [1, '#ffb08a']]} />
        <Fade id="bd-sea" stops={[[0, '#a93a1c'], [1, '#1b0805']]} />
        <Glow id="bd-sunglow" colour="#ffd9c4" opacity="0.75" />
      </defs>
      <rect width="1600" height="600" fill="url(#bd-sky)" />
      <Depth by={60}>
        <circle cx="800" cy="500" r="430" fill="url(#bd-sunglow)" />
        <circle cx="800" cy="520" r="190" fill="#ffd0b4" />
      </Depth>
      <rect y="580" width="1600" height="320" fill="url(#bd-sea)" />
      {/* Sunlight broken up on the water. */}
      <g stroke="#ffd0b4" strokeLinecap="round" strokeWidth="5">
        {[[604, 380], [624, 300], [648, 340], [676, 230], [708, 270], [744, 170], [786, 220], [834, 120]].map(([y, width]) => (
          <path key={y} d={`M${800 - width / 2} ${y} H${800 + width / 2}`} opacity={0.75 - (y - 600) / 400} />
        ))}
      </g>
      <path d="M0 582 C 130 540 230 548 360 582 Z" fill="#3a1209" />
      <path d="M1180 582 C 1320 536 1460 552 1600 522 V 582 Z" fill="#3a1209" />
      <Depth by={-40}>
        <path d="M0 780 C 220 724 420 790 640 836 L 640 900 H 0 Z" fill={BLACK} />
        <path d="M1600 770 C 1390 726 1180 800 980 844 L 980 900 H 1600 Z" fill={BLACK} />
        <Palm x={330} y={330} size={1.55} />
        <Palm x={170} y={450} size={1.15} lean={-1} />
        <Palm x={1290} y={360} size={1.45} lean={-1} />
        <Palm x={1450} y={470} size={1.05} />
      </Depth>
    </Scene>
  )
}

const MINI = 'M-10 -96 h20 v22 c0 12 18 16 18 34 v82 a8 8 0 0 1 -8 8 h-40 a8 8 0 0 1 -8 -8 v-82 c0 -18 18 -22 18 -34 z'

function BottlingLine() {
  return (
    <Scene>
      <defs>
        <Fade id="bd-plant" stops={[[0, BLACK], [0.7, '#2b0f08'], [1, '#5a1f10']]} />
        <Glow id="bd-lamp" colour={ORANGE} opacity="0.55" />
      </defs>
      <rect width="1600" height="900" fill="url(#bd-plant)" />
      <ellipse cx="800" cy="440" rx="560" ry="420" fill="url(#bd-lamp)" />
      <Depth by={50}>
        {/* Windows high on the wall. */}
        {[90, 330, 1150, 1390].map((x) => (
          <g key={x} stroke={GREY} strokeOpacity="0.22" strokeWidth="4" fill="#ffffff" fillOpacity="0.05">
            <path d={`M${x} 130 h140 v200 h-140 z M${x + 70} 130 v200 M${x} 230 h140`} />
          </g>
        ))}
        <path d="M0 96 H1600" stroke={GREY} strokeOpacity="0.5" strokeWidth="26" />
        <path d="M0 88 H1600" stroke="#fff" strokeOpacity="0.35" strokeWidth="4" />
      </Depth>
      {/* Filling heads over the belt. */}
      {[140, 340, 540, 1060, 1260, 1460].map((x, i) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <g className="xp-fill-head" style={{ animationDelay: `${i * -0.3}s` }}>
            <rect x="-9" y="96" width="18" height="380" fill="#3a3a3a" />
            <rect x="-26" y="470" width="52" height="54" rx="8" fill={GREY} />
            <path d="M-8 524 h16 l-4 34 h-8 z" fill={GREY} />
            <path d="M0 558 V 606" stroke={ORANGE} strokeWidth="6" strokeLinecap="round" />
          </g>
        </g>
      ))}
      {/* Bottles riding the belt; one spacing of travel loops without a jump. */}
      <g className="xp-belt-run" fill="#6b2a17" stroke="#ff9a6c" strokeOpacity="0.6" strokeWidth="3">
        {Array.from({ length: 11 }, (_, i) => (
          <path key={i} d={MINI} transform={`translate(${i * 200 - 260} 680)`} />
        ))}
      </g>
      <rect y="730" width="1600" height="44" fill="#565656" />
      <rect y="730" width="1600" height="8" fill="#fff" opacity="0.4" />
      <rect y="774" width="1600" height="126" fill={BLACK} />
      {Array.from({ length: 17 }, (_, i) => (
        <circle key={i} cx={i * 100} cy="752" r="11" fill={BLACK} />
      ))}
    </Scene>
  )
}

function Case({ x, y, width = 118, height = 82, shade }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={width} height={height} rx="4" fill={shade} />
      <rect x={width / 2 - 9} width="18" height={height} fill={ORANGE} opacity="0.55" />
      <rect width={width} height="6" fill="#fff" opacity="0.12" />
    </g>
  )
}

// A rack of stacked cases.
function Rack({ x, rows = 5, shade }) {
  return (
    <g>
      {Array.from({ length: rows }, (_, row) => (
        <g key={row}>
          <Case x={x} y={690 - row * 116} shade={shade} />
          <Case x={x + 126} y={690 - row * 116} shade={shade} />
          <rect x={x - 14} y={774 - row * 116} width="272" height="12" fill={GREY} opacity="0.55" />
        </g>
      ))}
      <path d={`M${x - 10} ${786 - rows * 116} V786 M${x + 254} ${786 - rows * 116} V786`} stroke={GREY} strokeOpacity="0.55" strokeWidth="10" />
    </g>
  )
}

function Warehouse() {
  return (
    <Scene>
      <defs>
        <Fade id="bd-store" stops={[[0, '#0d0503'], [1, '#3c150b']]} />
        <Fade id="bd-beam" stops={[[0, '#ffd9c4', 0.38], [1, '#ffd9c4', 0]]} />
        <Glow id="bd-floor" colour={ORANGE} opacity="0.6" />
      </defs>
      <rect width="1600" height="900" fill="url(#bd-store)" />
      <Depth by={30}>
        <g opacity="0.45">
          <Rack x={500} rows={4} shade="#4a2214" />
          <Rack x={850} rows={4} shade="#4a2214" />
        </g>
      </Depth>
      <Depth by={70}>
        {[380, 800, 1220].map((x) => (
          <g key={x}>
            <path d={`M${x} 0 V120`} stroke={GREY} strokeWidth="4" />
            <path d={`M${x - 44} 158 a44 38 0 0 1 88 0 z`} fill="#2c2c2c" />
            <ellipse cx={x} cy="158" rx="36" ry="9" fill="#ffd9c4" />
            <path d={`M${x - 36} 160 L${x - 210} 786 H${x + 210} L${x + 36} 160 Z`} fill="url(#bd-beam)" />
          </g>
        ))}
      </Depth>
      <rect y="786" width="1600" height="114" fill="#1a0906" />
      <ellipse cx="800" cy="790" rx="520" ry="110" fill="url(#bd-floor)" />
      <Rack x={40} shade="#7a3a22" />
      <Rack x={1314} shade="#7a3a22" />
    </Scene>
  )
}

function Stage() {
  return (
    <Scene>
      <defs>
        <Fade id="bd-hall" stops={[[0, BLACK], [0.65, '#1d0a06'], [1, '#43170b']]} />
        <Fade id="bd-spot" stops={[[0, '#ffd9c4', 0.34], [1, '#ffd9c4', 0]]} />
        <Glow id="bd-halo" colour={ORANGE} opacity="0.85" />
      </defs>
      <rect width="1600" height="900" fill="url(#bd-hall)" />
      <ellipse cx="800" cy="440" rx="600" ry="390" fill="url(#bd-halo)" />
      <Depth by={40}>
        {[
          [300, 500],
          [800, 800],
          [1300, 1100],
        ].map(([top, foot]) => (
          <path key={top} d={`M${top - 30} 0 L${foot - 200} 760 H${foot + 200} L${top + 30} 0 Z`} fill="url(#bd-spot)" />
        ))}
      </Depth>
      <ellipse cx="800" cy="770" rx="640" ry="92" fill={ORANGE} opacity="0.22" />
      <ellipse cx="800" cy="770" rx="420" ry="56" fill={ORANGE} opacity="0.3" />
    </Scene>
  )
}

export default function Backdrops() {
  return (
    <div className="xp-backdrops" aria-hidden="true">
      <Goa />
      <BottlingLine />
      <Warehouse />
      <Stage />
    </div>
  )
}
