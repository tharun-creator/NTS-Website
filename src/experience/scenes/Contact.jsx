import React from 'react'
import { companyFacts } from '../../data/siteData'

export const tel = (number) => `tel:${number.replace(/\s/g, '')}`

export const EMAILS = [
  ['Sales', companyFacts.salesEmail],
  ['Management', companyFacts.email],
  ['Plant', companyFacts.plantEmail],
]

export const PHONES = [
  ['Office', companyFacts.phone],
  ['Plant', companyFacts.alternatePhone],
  ['Export WhatsApp', companyFacts.exportWhatsapp],
]

export const List = ({ title, rows, href }) => (
  <div>
    <h3>{title}</h3>
    {rows.map(([label, value]) => (
      <a key={value} href={href(value)}>
        <small>{label}</small>
        {value}
      </a>
    ))}
  </div>
)

export default function Contact() {
  return (
    <section id="contact" className="xp-contact">
      <p className="xp-kicker">Contact</p>
      <h2 data-lines className="xp-display">
        Let&rsquo;s talk
      </h2>
      <div className="xp-contact__grid">
        <List title="Write" rows={EMAILS} href={(value) => `mailto:${value}`} />
        <List title="Call" rows={PHONES} href={tel} />
        <address>
          <h3>Visit</h3>
          <p>
            <small>Factory</small>
            {companyFacts.facility}
          </p>
          <p>
            <small>Registered office</small>
            {companyFacts.registeredAddress}
          </p>
        </address>
      </div>
    </section>
  )
}
