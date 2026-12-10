import React, { useEffect, useMemo, useState } from 'react'
import { MapPin, CalendarDays, Users, SlidersHorizontal, X, Check } from 'lucide-react'
import { api, go, store } from '../lib/api'
import { DEFAULT_FILTERS, SORTS, filterHotels, formatPrice, nightsBetween, priceQuote, sortHotels } from '../lib/booking'
import { Amenity, DemoNote, RatingBadge, Stars } from '../components/ui'

const AMENITY_FILTERS = ['pool', 'spa', 'breakfast', 'beach', 'gym', 'parking']
const RATING_FILTERS = [{ v: 0, l: 'Any' }, { v: 8.5, l: '8.5+' }, { v: 9, l: '9+' }]

const shortDate = iso => iso ? new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : ''

export default function Results() {
  const search = store.get('hotel_search', {})
  const guests = Number(search.guests) || 2
  const nights = nightsBetween(search.checkin, search.checkout)

  const [hotels, setHotels] = useState(null)
  const [error, setError] = useState('')
  const [sort, setSort] = useState('recommended')
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [filtersOpen, setFiltersOpen] = useState(false)

  useEffect(() => {
    let alive = true
    api.hotels()
      .then(list => { if (alive) setHotels(list) })
      .catch(err => { if (alive) setError(err.message === 'API base URL not configured' ? 'API base URL not configured. Set VITE_API_URL.' : 'Failed to load hotels') })
    return () => { alive = false }
  }, [])

  const inCity = useMemo(() => filterHotels(hotels, { city: search.city, guests }), [hotels, search.city, guests])
  const shown = useMemo(() => sortHotels(filterHotels(inCity, { ...filters, guests }), sort), [inCity, filters, sort, guests])
  const priceCeiling = inCity.length ? Math.max(...inCity.map(h => h.priceFrom)) : 0
  const priceFloor = inCity.length ? Math.min(...inCity.map(h => h.priceFrom)) : 0
  const activeCount = (filters.maxPrice != null ? 1 : 0) + filters.stars.length + filters.amenities.length + (filters.minRating ? 1 : 0) + (filters.freeCancellation ? 1 : 0)

  const toggle = (key, value) => setFilters(f => ({ ...f, [key]: f[key].includes(value) ? f[key].filter(x => x !== value) : [...f[key], value] }))

  function selectHotel(hotel) {
    store.set('hotel_selection', {
      hotelId: hotel.id, hotelName: hotel.name, checkin: search.checkin, checkout: search.checkout,
      city: search.city, guests
    })
    go('#/booking')
  }

  if (error) {
    return (
      <main className="wrap page-pad">
        <div className="error-panel">
          <div className="error" role="alert">{error}</div>
          <p className="muted">The hotel service did not respond. Check that the API is running, then try again.</p>
          <button className="btn btn-secondary" onClick={() => window.location.reload()}>Try again</button>
        </div>
      </main>
    )
  }

  return (
    <main className="results-page">
      <div className="results-bar">
        <div className="wrap results-bar-inner">
          <div className="trip-summary" data-testid="trip-summary">
            <span><MapPin size={16} aria-hidden="true" /> {search.city || 'All destinations'}</span>
            {search.checkin && <span><CalendarDays size={16} aria-hidden="true" /> {shortDate(search.checkin)} – {shortDate(search.checkout)}{nights > 0 ? `, ${nights} ${nights === 1 ? 'night' : 'nights'}` : ''}</span>}
            <span><Users size={16} aria-hidden="true" /> {guests} {guests === 1 ? 'guest' : 'guests'}</span>
          </div>
          <a className="link-btn" href="#/search">Change search</a>
        </div>
      </div>

      <div className="wrap results-layout">
        <aside className={'filters' + (filtersOpen ? ' open' : '')} aria-label="Filters" data-testid="filters">
          <div className="filters-head">
            <h2>Filters</h2>
            {activeCount > 0 && <button className="link-btn" data-testid="clear-filters" onClick={() => setFilters(DEFAULT_FILTERS)}>Clear all</button>}
            <button className="icon-btn filters-close" aria-label="Close filters" onClick={() => setFiltersOpen(false)}><X size={20} /></button>
          </div>

          {inCity.length > 1 && (
            <fieldset>
              <legend>Max price per night</legend>
              <input
                type="range" data-testid="price-filter" aria-label="Maximum price per night"
                min={priceFloor} max={priceCeiling} step={50}
                value={filters.maxPrice ?? priceCeiling}
                onChange={e => setFilters(f => ({ ...f, maxPrice: Number(e.target.value) >= priceCeiling ? null : Number(e.target.value) }))}
              />
              <div className="range-labels"><span>{formatPrice(priceFloor)}</span><b data-testid="price-filter-value">{formatPrice(filters.maxPrice ?? priceCeiling)}</b></div>
            </fieldset>
          )}

          <fieldset>
            <legend>Hotel class</legend>
            <div className="chip-row">
              {[5, 4, 3].map(s => (
                <button key={s} type="button" className="chip" aria-pressed={filters.stars.includes(s)} data-testid={`star-filter-${s}`} onClick={() => toggle('stars', s)}>{s} stars</button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>Guest rating</legend>
            <div className="segmented" role="radiogroup" aria-label="Minimum guest rating">
              {RATING_FILTERS.map(r => (
                <button key={r.v} type="button" role="radio" aria-checked={filters.minRating === r.v} data-testid={`rating-filter-${r.l}`} onClick={() => setFilters(f => ({ ...f, minRating: r.v }))}>{r.l}</button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>Amenities</legend>
            {AMENITY_FILTERS.map(a => (
              <label key={a} className="check">
                <input type="checkbox" data-testid={`amenity-filter-${a}`} checked={filters.amenities.includes(a)} onChange={() => toggle('amenities', a)} />
                <span className="box"><Check size={13} strokeWidth={3} aria-hidden="true" /></span>
                <Amenity id={a} />
              </label>
            ))}
          </fieldset>

          <fieldset>
            <legend>Booking terms</legend>
            <label className="check">
              <input type="checkbox" data-testid="free-cancellation-filter" checked={filters.freeCancellation} onChange={e => setFilters(f => ({ ...f, freeCancellation: e.target.checked }))} />
              <span className="box"><Check size={13} strokeWidth={3} aria-hidden="true" /></span>
              Free cancellation
            </label>
          </fieldset>
          <button className="btn btn-primary btn-block filters-apply" onClick={() => setFiltersOpen(false)}>Show {shown.length} hotels</button>
        </aside>

        <section className="results-main" aria-labelledby="results-title">
          <div className="results-head">
            <div>
              <h1 id="results-title">{search.city ? `Hotels in ${search.city}` : 'All hotels'}</h1>
              <p className="muted" data-testid="results-count" aria-live="polite">
                {hotels === null ? 'Loading hotels…' : `${shown.length} ${shown.length === 1 ? 'hotel' : 'hotels'} available${activeCount ? ` of ${inCity.length}` : ''}`}
              </p>
            </div>
            <div className="results-tools">
              <button className="btn btn-secondary filters-toggle" onClick={() => setFiltersOpen(true)}>
                <SlidersHorizontal size={16} aria-hidden="true" /> Filters{activeCount ? ` (${activeCount})` : ''}
              </button>
              <label className="sort">
                <span>Sort by</span>
                <select data-testid="sort-select" value={sort} onChange={e => setSort(e.target.value)}>
                  {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
                </select>
              </label>
            </div>
          </div>

          {hotels === null ? (
            <div className="hotel-list" aria-busy="true">{[0, 1, 2].map(i => <div key={i} className="hotel-card skeleton" />)}</div>
          ) : shown.length === 0 ? (
            <div className="empty" data-testid="empty-results">
              <h2>No hotels found</h2>
              <p className="muted">
                {inCity.length ? 'No hotels match these filters. Try removing one.' : 'No hotels found. Try a different destination, such as İstanbul or Antalya.'}
              </p>
              {inCity.length ? <button className="btn btn-secondary" onClick={() => setFilters(DEFAULT_FILTERS)}>Clear filters</button> : <a className="btn btn-secondary" href="#/search">Change search</a>}
            </div>
          ) : (
            <ol className="hotel-list">
              {shown.map(h => {
                const q = priceQuote(h.priceFrom, nights)
                return (
                  <li key={h.id} className="hotel-card" data-testid="hotel-card" data-hotel-id={h.id} data-price={h.priceFrom} data-rating={h.rating} data-city={h.city} data-amenities={h.amenities.join(' ')}>
                    <div className="hotel-photo"><img src={h.image} alt={`${h.name}`} loading="lazy" /></div>
                    <div className="hotel-info">
                      <span className="eyebrow-line"><Stars count={h.stars} /> {h.typeLabel}</span>
                      <h2 className="hotel-name" data-testid="hotel-name">{h.name}</h2>
                      <p className="muted location"><MapPin size={14} aria-hidden="true" /> <span data-testid="hotel-location">{h.neighbourhood}, {h.district}, {h.city}</span></p>
                      <ul className="amenity-list">{h.amenities.filter(a => a !== 'wifi').slice(0, 4).map(a => <li key={a}><Amenity id={a} /></li>)}</ul>
                      {h.freeCancellation && <p className="good"><Check size={15} strokeWidth={2.5} aria-hidden="true" /> Free cancellation on selected rooms</p>}
                    </div>
                    <div className="hotel-price">
                      <RatingBadge score={h.rating} reviews={h.reviewCount} />
                      <div className="price-block">
                        <span className="muted small">from</span>
                        <b data-testid="hotel-price">{formatPrice(h.priceFrom)}</b>
                        <span className="muted small">per night</span>
                        {nights > 0 && <span className="small total-line" data-testid="hotel-total">{formatPrice(q.total)} for {nights} {nights === 1 ? 'night' : 'nights'}</span>}
                      </div>
                      <button className="btn btn-primary" data-testid="select-hotel-btn" onClick={() => selectHotel(h)} aria-label={`Select ${h.name}`}>Select</button>
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
          <DemoNote />
        </section>
      </div>
    </main>
  )
}
