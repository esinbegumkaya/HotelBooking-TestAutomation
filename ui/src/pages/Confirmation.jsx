import React, { useEffect, useState } from 'react'
import { CircleCheck, MapPin, CalendarDays, Users, BedDouble, Mail } from 'lucide-react'
import { api, hashParams } from '../lib/api'
import { formatPrice } from '../lib/booking'

const longDate = iso => iso ? new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : ''

export default function Confirmation() {
  const [resId, setResId] = useState('')
  const [booking, setBooking] = useState(null)
  const [hotel, setHotel] = useState(null)

  useEffect(() => {
    const id = hashParams().get('id')
    if (!id) { setResId('N/A'); return }
    api.booking(id)
      .then(b => {
        setResId(b && b.id ? String(b.id) : 'Not found')
        setBooking(b)
        if (b?.hotelId) api.hotel(b.hotelId).then(setHotel).catch(() => {})
      })
      .catch(err => setResId(err.message === 'API base URL not configured' ? 'API not configured' : 'Error'))
  }, [])

  return (
    <main className="confirmation-page wrap page-pad">
      <ol className="steps" aria-label="Booking progress">
        <li className="done">Search</li>
        <li className="done">Room and guest details</li>
        <li className="current" aria-current="step">Confirmation</li>
      </ol>

      <div className="confirm-card">
        <div className="confirm-head">
          <CircleCheck size={44} strokeWidth={1.6} aria-hidden="true" />
          <div>
            <h1 data-testid="success-message">Booking Confirmed!</h1>
            <p className="muted">
              {booking?.email ? <>A summary would be sent to <b>{booking.email}</b> in a real system.</> : 'Your reservation has been successfully created.'}
            </p>
          </div>
        </div>

        <div className="ticket">
          <div className="ticket-main">
            {hotel && <img src={hotel.image} alt="" className="ticket-img" />}
            <div className="ticket-body">
              <h2>{hotel?.name || 'Your hotel'}</h2>
              {hotel && <p className="muted"><MapPin size={14} aria-hidden="true" /> {hotel.neighbourhood}, {hotel.city}</p>}
              {booking && (
                <dl className="ticket-facts">
                  <div><dt><CalendarDays size={14} aria-hidden="true" /> Check-in</dt><dd>{longDate(booking.checkin)}</dd></div>
                  <div><dt><CalendarDays size={14} aria-hidden="true" /> Check-out</dt><dd>{longDate(booking.checkout)}</dd></div>
                  {booking.guests && <div><dt><Users size={14} aria-hidden="true" /> Guests</dt><dd>{booking.guests}</dd></div>}
                  {booking.roomName && <div><dt><BedDouble size={14} aria-hidden="true" /> Room</dt><dd>{booking.roomName}</dd></div>}
                  <div><dt><Mail size={14} aria-hidden="true" /> Guest</dt><dd>{booking.firstname} {booking.lastname}</dd></div>
                </dl>
              )}
            </div>
          </div>
          <div className="ticket-stub">
            <span className="muted small">Reservation ID</span>
            <strong className="res-id" data-testid="reservation-id">{resId}</strong>
            {booking?.totalPrice != null && (
              <>
                <span className="muted small">Total</span>
                <b data-testid="confirmation-total">{formatPrice(booking.totalPrice)}</b>
              </>
            )}
          </div>
        </div>

        <div className="confirm-actions">
          <a className="btn btn-primary" href={'#/manage?id=' + encodeURIComponent(booking?.id ?? '')} data-testid="manage-this-booking">Manage this booking</a>
          <a className="btn btn-secondary" href="#/">Back to home</a>
        </div>
      </div>
    </main>
  )
}
