import React, { useEffect, useState } from 'react'
import { MapPin, Users, Search as SearchIcon } from 'lucide-react'
import { api, go, hashParams, store } from '../lib/api'
import { MAX_GUESTS, nightsBetween, todayISO, validateSearch } from '../lib/booking'

const FALLBACK_CITIES = ['İstanbul', 'Kapadokya', 'Antalya', 'Bodrum', 'İzmir', 'Ankara']

export default function Search() {
  // A destination link may pre-fill the city; a plain visit starts empty.
  const [city, setCity] = useState(() => hashParams().get('city') || '')
  const [checkin, setCheckin] = useState('')
  const [checkout, setCheckout] = useState('')
  const [guests, setGuests] = useState('2')
  const [error, setError] = useState('')
  const [cities, setCities] = useState(FALLBACK_CITIES)

  useEffect(() => {
    api.cities().then(list => setCities(list.map(c => c.name))).catch(() => {})
  }, [])

  function onSearch(e) {
    e?.preventDefault()
    const message = validateSearch({ checkin, checkout, guests: Number(guests) })
    if (message) { setError(message); return }
    setError('')
    store.set('hotel_search', { city: city.trim(), checkin, checkout, guests: Number(guests) })
    go('#/results')
  }

  const nights = nightsBetween(checkin, checkout)
  const today = todayISO()

  return (
    <main className="search-page">
      <div className="search-art" aria-hidden="true">
        <img src="/img/city-cappadocia.webp" alt="" />
      </div>
      <div className="search-panel">
        <p className="kicker">Step 1 of 3</p>
        <h1>Where are you going?</h1>
        <p className="lede">Search 35 hotels across İstanbul, Kapadokya, Antalya, Bodrum, İzmir and Ankara.</p>

        <form className="search-form" onSubmit={onSearch} noValidate>
          <div className="field">
            <label htmlFor="city">Destination</label>
            <div className="input-icon">
              <MapPin size={18} aria-hidden="true" />
              <input
                id="city"
                data-testid="city-input"
                list="cities-list"
                value={city}
                onChange={e => setCity(e.target.value)}
                placeholder="İstanbul, Kapadokya, Antalya…"
                autoComplete="off"
              />
            </div>
            <datalist id="cities-list">{cities.map(c => <option key={c} value={c} />)}</datalist>
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="checkin">Check-in</label>
              <div>
                <input id="checkin" data-testid="checkin-input" type="date" min={today} value={checkin} onChange={e => setCheckin(e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="checkout">Check-out</label>
              <div>
                <input id="checkout" data-testid="checkout-input" type="date" min={checkin || today} value={checkout} onChange={e => setCheckout(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="field">
            <label htmlFor="guests">Guests</label>
            <div className="input-icon">
              <Users size={18} aria-hidden="true" />
              <select id="guests" data-testid="guests-select" value={guests} onChange={e => setGuests(e.target.value)}>
                {Array.from({ length: MAX_GUESTS }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n} {n === 1 ? 'guest' : 'guests'}</option>)}
              </select>
            </div>
          </div>

          <div className="search-summary" aria-live="polite">
            {nights > 0 && !error ? <span data-testid="nights-summary">{nights} {nights === 1 ? 'night' : 'nights'}</span> : null}
          </div>
          <div data-testid="date-error" className="error" role="alert" aria-live="polite">{error}</div>

          <button type="submit" className="btn btn-primary btn-lg btn-block" data-testid="search-btn">
            <SearchIcon size={18} aria-hidden="true" /> Search hotels
          </button>
        </form>
      </div>
    </main>
  )
}
