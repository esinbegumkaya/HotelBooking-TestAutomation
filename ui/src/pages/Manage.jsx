import React, { useState } from 'react'
import { Search as SearchIcon, CalendarDays, Users, BedDouble, MapPin, CircleCheck, TriangleAlert } from 'lucide-react'
import { api, hashParams } from '../lib/api'
import { formatPrice, isValidEmail } from '../lib/booking'

const longDate = iso => iso ? new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : ''
const NOT_FOUND = 'No booking matches that reservation ID and email.'

export default function Manage() {
  const [resId, setResId] = useState(() => hashParams().get('id') || '')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [booking, setBooking] = useState(null)
  const [hotel, setHotel] = useState(null)
  const [stage, setStage] = useState('lookup') // lookup | found | confirm-cancel | cancelled
  const [busy, setBusy] = useState(false)

  async function onFind(e) {
    e.preventDefault()
    setBooking(null); setHotel(null); setStage('lookup')
    if (!resId.trim() || !email.trim()) { setError('Enter your reservation ID and email.'); return }
    if (!isValidEmail(email)) { setError('Please enter a valid email address.'); return }
    setError(''); setBusy(true)
    try {
      const b = await api.booking(resId.trim())
      if (String(b.email || '').toLowerCase() !== email.trim().toLowerCase()) throw Object.assign(new Error('mismatch'), { status: 404 })
      setBooking(b); setStage('found')
      api.hotel(b.hotelId).then(setHotel).catch(() => {})
    } catch (err) {
      setError(err.status === 404 ? NOT_FOUND : 'The booking service is not responding. Try again shortly.')
    } finally { setBusy(false) }
  }

  async function onCancel() {
    setBusy(true)
    try {
      await api.cancelBooking(booking.id)
      setStage('cancelled')
    } catch { setError('The booking could not be cancelled. Try again shortly.') }
    finally { setBusy(false) }
  }

  return (
    <main className="manage-page wrap page-pad">
      <div className="manage-layout">
        <div>
          <p className="kicker">Manage booking</p>
          <h1>Find your reservation</h1>
          <p className="lede">Enter the reservation ID from your confirmation and the email you booked with.</p>
          <form className="panel manage-form" onSubmit={onFind} noValidate>
            <div className="field">
              <label htmlFor="manage-id">Reservation ID</label>
              <input id="manage-id" data-testid="manage-id-input" value={resId} onChange={e => setResId(e.target.value)} inputMode="numeric" autoComplete="off" />
            </div>
            <div className="field">
              <label htmlFor="manage-email">Email</label>
              <input id="manage-email" data-testid="manage-email-input" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
            </div>
            <div className="error" data-testid="manage-error" role="alert" aria-live="polite">{error}</div>
            <button className="btn btn-primary btn-block" data-testid="manage-find-btn" disabled={busy}><SearchIcon size={17} aria-hidden="true" /> Find booking</button>
          </form>
        </div>

        <div aria-live="polite">
          {stage === 'cancelled' ? (
            <div className="panel cancelled" data-testid="cancel-success">
              <CircleCheck size={36} strokeWidth={1.6} aria-hidden="true" />
              <h2>Booking cancelled</h2>
              <p className="muted">Reservation {booking.id} has been cancelled and removed.</p>
              <a className="btn btn-secondary" href="#/search">Find another stay</a>
            </div>
          ) : booking ? (
            <article className="panel manage-result" data-testid="manage-result" data-booking-id={booking.id}>
              {hotel && <img src={hotel.image} alt="" className="manage-img" />}
              <div className="manage-body">
                <span className="status-pill">Confirmed</span>
                <h2>{hotel?.name || 'Hotel #' + booking.hotelId}</h2>
                {hotel && <p className="muted"><MapPin size={14} aria-hidden="true" /> {hotel.neighbourhood}, {hotel.city}</p>}
                <dl className="ticket-facts">
                  <div><dt><CalendarDays size={14} aria-hidden="true" /> Dates</dt><dd>{longDate(booking.checkin)} – {longDate(booking.checkout)}</dd></div>
                  {booking.guests && <div><dt><Users size={14} aria-hidden="true" /> Guests</dt><dd>{booking.guests}</dd></div>}
                  {booking.roomName && <div><dt><BedDouble size={14} aria-hidden="true" /> Room</dt><dd>{booking.roomName}</dd></div>}
                  {booking.totalPrice != null && <div><dt>Total</dt><dd>{formatPrice(booking.totalPrice)}</dd></div>}
                </dl>
                {stage === 'confirm-cancel' ? (
                  <div className="cancel-confirm" role="group" aria-label="Confirm cancellation">
                    <p><TriangleAlert size={16} aria-hidden="true" /> Cancel this booking? This cannot be undone.</p>
                    <div className="row-gap">
                      <button className="btn btn-danger" data-testid="confirm-cancel-btn" onClick={onCancel} disabled={busy}>Yes, cancel booking</button>
                      <button className="btn btn-secondary" onClick={() => setStage('found')}>Keep booking</button>
                    </div>
                  </div>
                ) : (
                  <button className="btn btn-secondary" data-testid="cancel-booking-btn" onClick={() => setStage('confirm-cancel')}>Cancel booking</button>
                )}
              </div>
            </article>
          ) : (
            <div className="manage-empty">
              <img src="/img/lobby-01.webp" alt="" />
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
