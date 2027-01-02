import React, { useState } from 'react'
import { companyFacts } from '../../data/siteData'
import { PillButton } from '../ui/Controls'
import { EMAILS, List, PHONES, tel } from './Contact'

const TOPICS = ['Distribution', 'Contract bottling', 'Export', 'Other']

const CHATS = [
  ['Sales', companyFacts.whatsapp],
  ['Export', companyFacts.exportWhatsapp],
]

const PLACES = [
  ['Factory', companyFacts.facility, `${companyFacts.legalName}, ${companyFacts.facility}`],
  ['Registered office', companyFacts.registeredAddress, companyFacts.registeredAddress],
]

const whatsapp = (number) => `https://wa.me/${number.replace(/\D/g, '')}`
const map = (query) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`

// There is no server to receive it, so the visitor's own email app sends it.
const draft = ({ name, company, email, phone, topic, message }) => {
  const from = [name, company, email, phone].filter(Boolean).join('\n')
  const subject = encodeURIComponent(`${topic} enquiry from ${name}`)
  const body = encodeURIComponent(`${message}\n\n${from}`)
  return `mailto:${companyFacts.salesEmail}?subject=${subject}&body=${body}`
}

const Field = ({ label, optional, area, ...props }) => {
  const Input = area ? 'textarea' : 'input'
  return (
    <label className="xp-reach__field">
      <span>
        {label}
        {optional && <small> (optional)</small>}
      </span>
      <Input required={!optional} {...props} />
    </label>
  )
}

export default function ContactPage() {
  const [opened, setOpened] = useState(false)

  const send = (event) => {
    event.preventDefault()
    const values = Object.fromEntries([...new FormData(event.currentTarget)].map(([key, value]) => [key, value.trim()]))
    window.location.href = draft(values)
    setOpened(true)
  }

  return (
    <section className="xp-reach">
      <header className="xp-reach__head">
        <p className="xp-kicker">Contact</p>
        <h1 data-lines>Let&rsquo;s talk</h1>
        <p>Tell us the spirit, the pack and the market you have in mind.</p>
      </header>

      <div className="xp-reach__grid">
        <form className="xp-reach__form" onSubmit={send}>
          <h2>Send an enquiry</h2>
          <div className="xp-reach__pair">
            <Field label="Your name" name="name" autoComplete="name" maxLength={80} />
            <Field label="Company" name="company" autoComplete="organization" maxLength={120} optional />
            <Field label="Email" name="email" type="email" autoComplete="email" maxLength={120} pattern=".+@.+\..+" />
            <Field label="Phone" name="phone" type="tel" autoComplete="tel" maxLength={30} optional />
          </div>
          <fieldset className="xp-reach__topics">
            <legend>What is it about?</legend>
            {TOPICS.map((topic, index) => (
              <label key={topic}>
                <input type="radio" name="topic" value={topic} defaultChecked={index === 0} />
                <span>{topic}</span>
              </label>
            ))}
          </fieldset>
          <Field label="Message" name="message" rows={5} maxLength={1500} area />
          <PillButton type="submit">Send enquiry</PillButton>
          <p className="xp-reach__note" role="status">
            {opened ? 'Your email app should open with the message ready. Press send there. If nothing opens, write to ' : 'Send opens your email app with the message filled in, addressed to '}
            <a href={`mailto:${companyFacts.salesEmail}`}>{companyFacts.salesEmail}</a>.
          </p>
        </form>

        <div className="xp-reach__direct">
          <div>
            <h3>WhatsApp</h3>
            {CHATS.map(([label, number]) => (
              <a key={label} href={whatsapp(number)} target="_blank" rel="noopener noreferrer">
                <small>{label}</small>
                {number}
              </a>
            ))}
          </div>
          <List title="Write" rows={EMAILS} href={(value) => `mailto:${value}`} />
          <List title="Call" rows={PHONES.slice(0, 2)} href={tel} />
        </div>
      </div>

      <div className="xp-reach__places">
        {PLACES.map(([label, address, query]) => (
          <address key={label}>
            <h2>{label}</h2>
            <p>{address}</p>
            <PillButton tone="black" href={map(query)} target="_blank" rel="noopener noreferrer" icon="↗">
              Open in Maps
            </PillButton>
          </address>
        ))}
      </div>
    </section>
  )
}
