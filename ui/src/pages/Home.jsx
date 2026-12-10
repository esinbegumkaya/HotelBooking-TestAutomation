import React, { useEffect, useState } from 'react'
import { ArrowRight, MapPin, ShieldCheck, BadgeCheck, Ticket } from 'lucide-react'
import { api, go } from '../lib/api'
import { formatPrice, sortHotels } from '../lib/booking'
import { RatingBadge, Stars } from '../components/ui'

export default function Home() {
  const [cities, setCities] = useState(null)
  const [hotels, setHotels] = useState([])
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    let alive = true
    Promise.all([api.cities(), api.hotels()])
      .then(([c, h]) => { if (alive) { setCities(c); setHotels(h) } })
      .catch(() => { if (alive) { setOffline(true); setCities([]) } })
    return () => { alive = false }
  }, [])

  const fromPrice = id => {
    const list = hotels.filter(h => h.cityId === id)
    return list.length ? Math.min(...list.map(h => h.priceFrom)) : null
  }
  const featured = sortHotels(hotels, 'rating').slice(0, 3)

  return (
    <main className="home-page">
      <section className="hero">
        <img className="hero-img" src="/img/city-istanbul-galata.webp" alt="" fetchpriority="high" />
        <div className="hero-shade" />
        <div className="wrap hero-inner">
          <p className="hero-kicker">35 hotels in six Turkish destinations</p>
          <h1>From Bosphorus palaces to Cappadocia caves, book the stay that fits the trip.</h1>
          <div className="hero-actions">
            <button className="btn btn-primary btn-lg" data-testid="start-booking-btn" onClick={() => go('#/search')}>
              Start booking <ArrowRight size={18} aria-hidden="true" />
            </button>
            <a className="btn btn-ghost-light btn-lg" href="#/manage">Manage a booking</a>
          </div>
        </div>
        <p className="hero-credit">Galata, İstanbul</p>
      </section>

      <section className="wrap section">
        <div className="section-head">
          <h2>Where to next</h2>
          <p>Pick a destination to see what is available for your dates.</p>
        </div>
        {offline && <p className="notice">Destinations could not be loaded. Is the API running?</p>}
        <ul className="destinations" data-testid="destination-list">
          {(cities || Array.from({ length: 6 }, (_, i) => ({ id: 'sk' + i, skeleton: true }))).map(c => (
            <li key={c.id}>
              {c.skeleton ? <div className="destination skeleton" /> : (
                <a className="destination" href={'#/search?city=' + encodeURIComponent(c.name)} data-testid="destination-card" data-city={c.name}>
                  <span className="arch"><img src={c.image} alt="" loading="lazy" /></span>
                  <span className="destination-text">
                    <strong>{c.name}</strong>
                    <span>{c.tagline}</span>
                    <small>
                      {c.hotelCount} hotels{fromPrice(c.id) ? <> · from {formatPrice(fromPrice(c.id))}</> : null}
                    </small>
                  </span>
                </a>
              )}
            </li>
          ))}
        </ul>
      </section>

      {featured.length > 0 && (
        <section className="wrap section">
          <div className="section-head">
            <h2>Highest rated right now</h2>
            <p>Scores come from the demo dataset and change only when the seed is regenerated.</p>
          </div>
          <div className="featured">
            {featured.map(h => (
              <a key={h.id} className="feature-card" href={'#/search?city=' + encodeURIComponent(h.city)}>
                <img src={h.image} alt="" loading="lazy" />
                <div>
                  <span className="eyebrow-line"><Stars count={h.stars} /> {h.typeLabel}</span>
                  <h3>{h.name}</h3>
                  <p className="muted"><MapPin size={14} aria-hidden="true" /> {h.neighbourhood}, {h.city}</p>
                  <div className="feature-foot">
                    <RatingBadge score={h.rating} reviews={h.reviewCount} compact />
                    <span className="price-inline">from <b>{formatPrice(h.priceFrom)}</b></span>
                  </div>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="wrap section promises">
        <div><BadgeCheck size={22} aria-hidden="true" /><h3>Clear prices</h3><p>The nightly rate, the number of nights and the total are shown before you book.</p></div>
        <div><ShieldCheck size={22} aria-hidden="true" /><h3>No payment details</h3><p>This demo never asks for a card. Bookings are stored in a mock API.</p></div>
        <div><Ticket size={22} aria-hidden="true" /><h3>Manage anytime</h3><p>Look up a reservation with its ID and email, and cancel it in one step.</p></div>
      </section>
    </main>
  )
}
