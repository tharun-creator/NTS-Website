import React from 'react'

// Wanted 999 cut into parts for the loading screen. All numbers are pixels in its photo.
export const PHOTO = '/experience/thumbs/wanted-999-vsop-brandy.webp'

// The printed parts, which look the same whether the bottle is full or empty.
export const LABEL =
  'M44 598 L62 581 125 573 200 572 260 575 300 582 322 598 322 662 336 670 336 716 320 724 320 808 300 826 240 848 185 852 125 848 65 826 46 808 46 722 33 712 33 672 46 664 Z'

// The threaded glass neck under the screw cap. The cap covers it until it lifts.
export function Neck({ fill }) {
  return (
    <g>
      {/* Wall, darkest at the sides where the glass is seen edge on. */}
      <path d="M142 68 V24 Q142 17 150 17 H218 Q226 17 226 24 V68 Z" fill={fill} />
      {/* Screw thread: each turn climbs from left to right. */}
      {[30, 40, 50].map((y) => (
        <g key={y} fill="none" strokeLinecap="round">
          <path d={`M139 ${y + 7} C 160 ${y + 9} 206 ${y + 1} 229 ${y - 3}`} stroke="#2a1206" strokeOpacity="0.6" strokeWidth="6" />
          <path d={`M139 ${y + 4.5} C 160 ${y + 6.5} 206 ${y - 1.5} 229 ${y - 5.5}`} stroke="#fff" strokeOpacity="0.85" strokeWidth="2.6" />
        </g>
      ))}
      {/* Locking ring above the label band. */}
      <rect x="135" y="57" width="98" height="11" rx="5.5" fill={fill} stroke="#2a1206" strokeOpacity="0.65" strokeWidth="1.5" />
      <path d="M141 60.5 H226" stroke="#fff" strokeOpacity="0.8" strokeWidth="2" strokeLinecap="round" />
      {/* Rounded lip and the open mouth. */}
      <rect x="138" y="15" width="92" height="12" rx="6" fill={fill} stroke="#2a1206" strokeOpacity="0.65" strokeWidth="1.5" />
      <ellipse cx="184" cy="19" rx="39" ry="4.5" fill="#2a1206" fillOpacity="0.35" stroke="#fff" strokeOpacity="0.9" strokeWidth="2" />
      <path d="M150 28 V55 M219 30 V54" stroke="#fff" strokeOpacity="0.75" strokeWidth="3.5" strokeLinecap="round" />
    </g>
  )
}

