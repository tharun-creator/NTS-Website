import React, { useEffect, useRef, useState } from 'react'
import { onPageReady } from '../../components/motion/pageReady'
import { BOTTLES } from '../bottles'
import { gsap, DUR, prefersReducedMotion, scrollToId } from '../motion'
import { RollText } from '../ui/Controls'

const LINKS = [
  ['Home', '/'],
  ['Brands', '#brands'],
  ['History', '#history'],
  ['Facility', '#facility'],
  ['About', '/about'],
  ['Contact', '/contact'],
]

export default function SiteNav({ onLeave }) {
  const [open, setOpen] = useState(false)
  const headerRef = useRef(null)
  const menuRef = useRef(null)
  const buttonRef = useRef(null)

  useEffect(() => {
    if (prefersReducedMotion()) return undefined
    const tag = headerRef.current.querySelector('.xp-tag')
    const button = buttonRef.current
    gsap.set(tag, { rotation: -70, yPercent: -110 })
    gsap.set(button, { x: 140, rotation: 300 })
    return onPageReady(() => {
      gsap.to(tag, { rotation: 0, yPercent: 0, duration: 1.6, ease: 'elastic.out(1, 0.45)', delay: 0.35 })
      gsap.to(button, { x: 0, rotation: 0, duration: 1.3, ease: 'xpOut', delay: 0.5 })
    })
  }, [])

  // The menu wipes open in a circle grown from the button.
  useEffect(() => {
    const menu = menuRef.current
    const still = prefersReducedMotion() ? 0 : 1
    const from = 'circle(0px at calc(100% - 44px) 44px)'
    if (!open) {
      gsap.to(menu, {
        clipPath: from,
        duration: 0.5 * still,
        ease: 'xpInOut',
        overwrite: true,
        onComplete: () => gsap.set(menu, { visibility: 'hidden' }),
      })
      return undefined
    }
    gsap.set(menu, { visibility: 'visible' })
    gsap.fromTo(
      menu,
      { clipPath: from },
      { clipPath: 'circle(160% at calc(100% - 44px) 44px)', duration: 0.95 * still, ease: 'xpInOut', overwrite: true }
    )
    gsap.fromTo(
      menu.querySelectorAll('[data-rise]'),
      { yPercent: 115 },
      { yPercent: 0, duration: DUR.base * still, ease: 'xpOut', stagger: 0.06 * still, delay: 0.3 * still, overwrite: true }
    )
    gsap.fromTo(
      menu.querySelectorAll('[data-tile]'),
      { scale: 0.6, autoAlpha: 0 },
      { scale: 1, autoAlpha: 1, duration: DUR.base * still, ease: 'xpOut', stagger: 0.04 * still, delay: 0.5 * still, overwrite: true }
    )
    const escape = (event) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current.focus()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [open])

  const follow = (event, href) => {
    setOpen(false)
    if (!href.startsWith('#')) return
    event.preventDefault()
    // Close the product view first, if it is covering the section.
    onLeave()
    requestAnimationFrame(() => scrollToId(href.slice(1)))
  }

  return (
    <header ref={headerRef} className="xp-nav">
      <a className="xp-tag" href="/" aria-label="NTS Distillers home">
        <img src="/logo.png" alt="" />
        <span>NTS</span>
        <small>Since 1980</small>
      </a>

      <div className="xp-scrim" data-open={open} onClick={() => setOpen(false)} />

      <div ref={menuRef} id="xp-menu" className="xp-menu">
        <nav aria-label="Main">
          {LINKS.map(([label, href]) => (
            <a key={label} href={href} className="xp-menu__link" onClick={(event) => follow(event, href)}>
              <span data-rise>
                <RollText>{label}</RollText>
              </span>
            </a>
          ))}
        </nav>
        <p className="xp-kicker">Our bottles</p>
        <ul>
          {BOTTLES.map((bottle) => (
            <li key={bottle.slug} data-tile>
              <a href={`/preview/products/${bottle.slug}`} aria-label={`${bottle.brand} ${bottle.product}`}>
                <img src={bottle.photo} alt="" loading="lazy" />
              </a>
            </li>
          ))}
        </ul>
      </div>

      <span className="xp-burger-slot">
        <button
          ref={buttonRef}
          type="button"
          className="xp-burger"
          aria-expanded={open}
          aria-controls="xp-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((value) => !value)}
        >
          <i />
          <i />
        </button>
      </span>
    </header>
  )
}
