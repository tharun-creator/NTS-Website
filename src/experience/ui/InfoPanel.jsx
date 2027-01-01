import React, { useEffect, useRef } from 'react'
import pages, { expansionData } from '../../components/ContentPage'
import { legalPages } from '../../components/LegalPage'

/** The wording of the old text pages, shown over the new site instead of navigating away. */
export default function InfoPanel({ page, onClose }) {
  const close = useRef(null)
  const content = legalPages[page] ?? pages[page]
  const timeline = expansionData[page]?.timeline

  useEffect(() => {
    const before = document.activeElement
    const overflow = document.body.style.overflow
    // Also tells the smooth scrolling to stop.
    document.body.style.overflow = 'hidden'
    close.current.focus()
    const escape = (event) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('keydown', escape)
      document.body.style.overflow = overflow
      before?.focus?.({ preventScroll: true })
    }
  }, [onClose])

  return (
    <div className="xp-panel" role="dialog" aria-modal="true" aria-label={content.eyebrow}>
      <div className="xp-panel__scrim" onClick={onClose} />
      <article className="xp-panel__sheet overflow-y-auto">
        <button ref={close} type="button" className="xp-panel__close" onClick={onClose}>
          Close
        </button>
        <p className="xp-kicker">{content.eyebrow}</p>
        <h2 className="xp-display">{content.title}</h2>
        <p>{content.intro}</p>
        {timeline && (
          <dl>
            {timeline.map((item) => (
              <div key={item.text}>
                <dt>{item.year}</dt>
                <dd>{item.text}</dd>
              </div>
            ))}
          </dl>
        )}
        {content.sections.map((section) => (
          <section key={section.heading}>
            <h3>{section.heading}</h3>
            <p>{section.body}</p>
          </section>
        ))}
        {content.updated && <small>{content.updated}</small>}
      </article>
    </div>
  )
}
