import React, { useEffect, useState } from 'react'
import { MapPin, BedDouble, Ruler, Users, Check, Coffee, ArrowLeft, ShieldCheck, LoaderCircle } from 'lucide-react'
import { api, go, store } from '../lib/api'
import { MESSAGES, formatPrice, nightsBetween, priceQuote, roomsForParty, validateGuest } from '../lib/booking'
import { DemoNote, RatingBadge, Stars } from '../components/ui'

// Re-exported for older imports and tests.
export { isValidEmail } from '../lib/booking'

const longDate = iso => iso ? new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : ''

export default function Booking() {
  const selection = store.get('hotel_selection', {})
  const guests = Number(selection.guests) || 2
  const nights = nightsBetween(selection.checkin, selection.checkout)

  const [hotel, setHotel] = useState(null)
  const [loadState, setLoadState] = useState(selection.hotelId ? 'loading' : 'none')
  const [roomId, setRoomId] = useState(null)
  const [firstname, setFirstname] = useState('')
  const [lastname, setLastname] = useState('')
  const [email, setEmail] = useState('')
  const [requests, setRequests] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!selection.hotelId) return
    let alive = true
    api.hotel(selection.hotelId)
      .then(h => {
        if (!alive) return
        setHotel(h)
        setLoadState('ready')
        const first = roomsForParty(h, guests).find(r => r.fits)
        if (first) setRoomId(first.id)
      })
      .catch(() => alive && setLoadState('failed'))
    return () => { alive = false }
  }, [selection.hotelId])

  const rooms = roomsForParty(hotel, guests)
  const room = rooms.find(r => r.id === roomId)
  const quote = priceQuote(room?.pricePerNight ?? hotel?.priceFrom ?? 0, nights)

  async function onConfirm(e) {
    e?.preventDefault()
    const message = validateGuest({ firstname, lastname, email })
    if (message) { setError(message); return }
    if (!selection.hotelId || !selection.checkin || !selection.checkout) { setError(MESSAGES.noHotel); return }
    if (room && !room.fits) { setError(MESSAGES.roomCapacity); return }
    setError('')
    setSubmitting(true)
    const payload = {
      firstname: firstname.trim(), lastname: lastname.trim(), email: email.trim(),
      hotelId: selection.hotelId, checkin: selection.checkin, checkout: selection.checkout,
      guests, nights,
      ...(room ? { roomId: room.id, roomName: room.name, pricePerNight: room.pricePerNight, totalPrice: quote.total, currency: hotel.currency } : {}),
      ...(requests.trim() ? { requests: requests.trim() } : {}),
      status: 'confirmed',
      createdAt: new Date().toISOString()
    }
    try {
      const data = await api.createBooking(payload)
      if (data?.id === undefined || data?.id === null) throw new Error('Missing booking ID')
      go('#/confirmation?id=' + encodeURIComponent(data.id))
    } catch {
      setError('Failed to create booking.')
      setSubmitting(false)
    }
  }

  return (
    <main className="booking-page wrap page-pad">
      <a className="back-link" href="#/results"><ArrowLeft size={16} aria-hidden="true" /> Back to results</a>
      <ol className="steps" aria-label="Booking progress">
        <li className="done">Search</li>
        <li className="current" aria-current="step">Room and guest details</li>
        <li>Confirmation</li>
      </ol>

      <div className="booking-layout">
        <form className="booking-form" onSubmit={onConfirm} noValidate>
          <section className="panel hotel-summary" id="hotelInfo">
            {hotel ? (
              <>
                <div className="gallery">
                  {hotel.gallery.slice(0, 3).map((src, i) => <img key={src} src={src} alt={i === 0 ? hotel.name : ''} />)}
                </div>
                <div className="hotel-summary-text">
                  <span className="eyebrow-line"><Stars count={hotel.stars} /> {hotel.typeLabel}</span>
                  <h1 data-testid="booking-hotel-name">{hotel.name}</h1>
                  <p className="muted"><MapPin size={14} aria-hidden="true" /> {hotel.neighbourhood}, {hotel.district}, {hotel.city}</p>
                  <RatingBadge score={hotel.rating} reviews={hotel.reviewCount} />
                </div>
              </>
            ) : (
              <div className="hotel-summary-text">
                <h1>{selection.hotelName || 'Your booking'}</h1>
                {loadState === 'loading' && <p className="muted"><LoaderCircle className="spin" size={16} aria-hidden="true" /> Loading room options…</p>}
                {loadState === 'failed' && <p className="notice">Room details could not be loaded. You can still request the booking.</p>}
                {loadState === 'none' && <p className="notice">No hotel selected yet. <a href="#/search">Start a search</a>.</p>}
              </div>
            )}
          </section>

          {rooms.length > 0 && (
            <section className="panel">
              <h2>Choose your room</h2>
              <div className="room-list" role="radiogroup" aria-label="Room type">
                {rooms.map(r => (
                  <label key={r.id} className={'room-option' + (r.id === roomId ? ' selected' : '') + (r.fits ? '' : ' disabled')} data-testid="room-option" data-room-id={r.id} data-price={r.pricePerNight} data-capacity={r.capacity}>
                    <input type="radio" name="room" value={r.id} checked={r.id === roomId} disabled={!r.fits} onChange={() => setRoomId(r.id)} />
                    <span className="room-main">
                      <strong>{r.name}</strong>
                      <span className="room-facts">
                        <span><BedDouble size={14} aria-hidden="true" /> {r.bed}</span>
                        <span><Ruler size={14} aria-hidden="true" /> {r.sizeSqm} m²</span>
                        <span><Users size={14} aria-hidden="true" /> Sleeps {r.capacity}</span>
                      </span>
                      <span className="room-terms">
                        {r.refundable ? <span className="good"><Check size={14} strokeWidth={2.5} aria-hidden="true" /> Free cancellation</span> : <span className="muted">Non-refundable</span>}
                        {r.breakfastIncluded && <span className="good"><Coffee size={14} aria-hidden="true" /> Breakfast included</span>}
                      </span>
                      {!r.fits && <span className="muted small">Too small for {guests} guests</span>}
                    </span>
                    <span className="room-price"><b>{formatPrice(r.pricePerNight)}</b><span className="muted small">per night</span></span>
                  </label>
                ))}
              </div>
            </section>
          )}

          <section className="panel">
            <h2>Guest details</h2>
            <p className="muted small">Use test data only. This demo stores bookings in a public mock API.</p>
            <div className="field-row">
              <div className="field">
                <label htmlFor="firstname">First name</label>
                <input id="firstname" data-testid="firstname-input" value={firstname} onChange={e => setFirstname(e.target.value)} autoComplete="given-name" />
              </div>
              <div className="field">
                <label htmlFor="lastname">Last name</label>
                <input id="lastname" data-testid="lastname-input" value={lastname} onChange={e => setLastname(e.target.value)} autoComplete="family-name" />
              </div>
            </div>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" data-testid="email-input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com" autoComplete="email" />
            </div>
            <div className="field">
              <label htmlFor="requests">Special requests <span className="muted">(optional)</span></label>
              <textarea id="requests" data-testid="requests-input" rows={3} maxLength={500} value={requests} onChange={e => setRequests(e.target.value)} placeholder="Late arrival, quiet room…" />
            </div>
            <div data-testid="form-error" className="error" role="alert" aria-live="polite">{error}</div>
          </section>
        </form>

        <aside className="panel price-summary" aria-label="Price summary">
          <h2>Your stay</h2>
          <dl className="stay-facts">
            <div><dt>Check-in</dt><dd>{longDate(selection.checkin) || '—'}</dd></div>
            <div><dt>Check-out</dt><dd>{longDate(selection.checkout) || '—'}</dd></div>
            <div><dt>Guests</dt><dd>{guests}</dd></div>
            {room && <div><dt>Room</dt><dd data-testid="summary-room">{room.name}</dd></div>}
          </dl>
          <div className="price-lines">
            <div><span>{formatPrice(quote.nightly)} × {nights} {nights === 1 ? 'night' : 'nights'}</span><span>{formatPrice(quote.total)}</span></div>
            <div className="muted small"><span>Taxes and fees</span><span>Included</span></div>
          </div>
          <div className="price-total"><span>Total</span><b data-testid="booking-total" data-total={quote.total}>{formatPrice(quote.total)}</b></div>
          <p className="pay-note"><ShieldCheck size={16} aria-hidden="true" /> No payment now. This demo never asks for card details.</p>
          <button type="button" className="btn btn-primary btn-lg btn-block" data-testid="confirm-booking-btn" onClick={onConfirm} disabled={submitting}>
            {submitting ? 'Booking…' : 'Confirm booking'}
          </button>
          <DemoNote />
        </aside>
      </div>
    </main>
  )
}
