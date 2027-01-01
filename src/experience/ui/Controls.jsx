import React from 'react'

/**
 * Pill button. `roll` swaps the label on hover, `cap` twists like unscrewing a
 * bottle cap, `pour` fills with liquid from the bottom.
 */
export function PillButton({ href, children, variant = 'roll', tone = 'orange', icon = '→', ...props }) {
  const Tag = href ? 'a' : 'button'
  return (
    <Tag className={`xp-pill xp-pill--${variant} xp-pill--${tone}`} href={href} type={href ? undefined : 'button'} {...props}>
      <span className="xp-pill__fill" aria-hidden="true" />
      <span className="xp-pill__label">
        <span>{children}</span>
        <span aria-hidden="true">{children}</span>
      </span>
      <span className="xp-pill__icon" aria-hidden="true">
        {icon}
      </span>
    </Tag>
  )
}

// Each letter rolls up in turn when the surrounding link is hovered or focused.
export function RollText({ children }) {
  return (
    <span className="xp-roll">
      <span className="sr-only">{children}</span>
      <span aria-hidden="true">
        {[...children].map((letter, index) => (
          <span key={index} className="xp-roll__letter" style={{ '--i': index }}>
            <span data-letter={letter === ' ' ? '\u00a0' : letter}>{letter === ' ' ? '\u00a0' : letter}</span>
          </span>
        ))}
      </span>
    </span>
  )
}

// Ice cubes and bottles drifting at their own scroll speeds. `kind` is 'ice' or a bottle's slug.
export function Floaties({ items }) {
  return (
    <div className="xp-floaties" aria-hidden="true">
      {items.map(([kind, left, top, size, speed, turn], index) => (
        <span key={index} data-float={speed} style={{ left: `${left}%`, top: `${top}%`, width: `${size}vmin` }}>
          <i
            className={`xp-float xp-float--${kind === 'ice' ? 'ice' : 'bottle'}`}
            style={{
              '--turn': `${turn}deg`,
              animationDelay: `${index * -0.7}s`,
              backgroundImage: kind === 'ice' ? undefined : `url(/experience/thumbs/${kind}.webp)`,
            }}
          />
        </span>
      ))}
    </div>
  )
}
