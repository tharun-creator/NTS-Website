import React from 'react'
import { companyFacts } from '../../data/siteData'
import { Floaties, RollText } from '../ui/Controls'

const PAGES = [
  ['Home', '/'],
  ['Brands', '/products'],
  ['About', '/about'],
  ['Distillery', '/distillery'],
  ['Achievements', '/achievements'],
  ['Contact', '/contact'],
]

const BRANDS = [
  ['Old Town', 'old-town-indian-blended-malt-whisky'],
  ['East Coast', 'east-coast-premium-malt-whisky'],
  ['Wanted 999', 'wanted-999-vsop-brandy'],
  ['Zipper', 'zipper-orange-vodka'],
  ['Canacona', 'canacona-blast-berry-vodka'],
]

const LEGAL = [
  ['Privacy', '/privacy'],
  ['Terms', '/terms'],
  ['Cookies', '/cookie-policy'],
  ['Responsible drinking', '/responsible-drinking'],
  ['FAQ', '/faq'],
]

const FLOATIES = [
  ['ice', 2, 46, 14, -30, 16],
  ['ice', 82, 58, 24, -20, -10],
  ['ice', 70, 8, 9, -45, 30],
  ['old-town-indian-blended-malt-whisky', 66, 16, 34, -30, 14],
  ['wanted-999-vsop-brandy', 80, 40, 30, -16, -16],
  ['east-coast-premium-malt-whisky', 52, 62, 28, -24, 10],
  ['zipper-orange-vodka', 88, 6, 24, -40, -10],
]

const reopenAgeGate = () => {
  localStorage.removeItem('nts_jd_age_verified')
  sessionStorage.removeItem('nts_jd_age_verified')
  localStorage.removeItem('nts_distillers_age_verified')
  window.dispatchEvent(new Event('reopen-age-gate'))
}

export default function Footer() {
  return (
    <footer className="xp-footer">
      <Floaties items={FLOATIES} />
      <div className="xp-footer__grid">
        <img src="/logo.png" alt="NTS Distillers" data-pop="-6" />
        <nav aria-label="Pages">
          <p className="xp-kicker">Pages</p>
          {PAGES.map(([label, href]) => (
            <a key={label} href={href} className="xp-footer__big">
              <RollText>{label}</RollText>
            </a>
          ))}
        </nav>
        <div>
        <nav aria-label="Brands">
          <p className="xp-kicker">Brands</p>
          {BRANDS.map(([label, slug]) => (
            <a key={label} href={`/preview/products/${slug}`} className="xp-footer__mid">
              <RollText>{label}</RollText>
            </a>
          ))}
        </nav>
        <address>
          <p className="xp-kicker">Say hello</p>
          <a href={`mailto:${companyFacts.email}`}>{companyFacts.email}</a>
          <a href={`mailto:${companyFacts.salesEmail}`}>{companyFacts.salesEmail}</a>
          <a href={`tel:${companyFacts.whatsapp.replace(/\s/g, '')}`}>{companyFacts.whatsapp}</a>
          <a href={`tel:${companyFacts.exportWhatsapp.replace(/\s/g, '')}`}>{companyFacts.exportWhatsapp}</a>
          <a href={companyFacts.instagramUrl} target="_blank" rel="noreferrer">
            {companyFacts.instagram}
          </a>
        </address>
        </div>
      </div>
      <div className="xp-footer__legal">
        <p>{companyFacts.facility}</p>
        <div>
          {LEGAL.map(([label, href]) => (
            <a key={label} href={href}>
              {label}
            </a>
          ))}
          <button type="button" onClick={reopenAgeGate}>
            Age check
          </button>
        </div>
        <p>
          © {new Date().getFullYear()} {companyFacts.legalName} Drink responsibly. For legal drinking age only.
        </p>
      </div>
    </footer>
  )
}
