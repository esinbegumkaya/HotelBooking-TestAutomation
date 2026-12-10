import React from 'react'
import {
  Star, Wifi, Waves, Sparkles, Dumbbell, Coffee, ParkingCircle, Umbrella, UtensilsCrossed,
  Wine, ConciergeBell, Plane, Baby, PawPrint, Accessibility, Sun, Presentation, Check
} from 'lucide-react'
import { AMENITY_LABELS, ratingLabel } from '../lib/booking'

// The brand mark: a caravanserai portal, the arch that also frames destination photos.
export function Logo({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="logo-mark">
      <path d="M4 29V14a12 12 0 0 1 24 0v15" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M10.5 29V16.5a5.5 5.5 0 0 1 11 0V29" fill="var(--saffron)" />
      <path d="M2 29h28" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

export function Stars({ count }) {
  return (
    <span className="stars" role="img" aria-label={`${count}-star hotel`} data-testid="hotel-stars" data-stars={count}>
      {Array.from({ length: count }, (_, i) => <Star key={i} size={13} fill="currentColor" strokeWidth={0} aria-hidden="true" />)}
    </span>
  )
}

export function RatingBadge({ score, reviews, compact = false }) {
  return (
    <span className={'rating' + (compact ? ' compact' : '')} data-testid="hotel-rating" data-rating={score}>
      <b>{score.toFixed(1)}</b>
      <span>
        <strong>{ratingLabel(score)}</strong>
        {!compact && <small>{reviews.toLocaleString('en-US')} reviews</small>}
      </span>
    </span>
  )
}

const AMENITY_ICON = {
  wifi: Wifi, pool: Waves, spa: Sparkles, gym: Dumbbell, breakfast: Coffee, parking: ParkingCircle,
  beach: Umbrella, restaurant: UtensilsCrossed, bar: Wine, 'room-service': ConciergeBell,
  'airport-shuttle': Plane, family: Baby, 'pet-friendly': PawPrint, accessible: Accessibility,
  terrace: Sun, 'meeting-rooms': Presentation
}

export function Amenity({ id, withLabel = true }) {
  const Icon = AMENITY_ICON[id] || Check
  return (
    <span className="amenity" data-amenity={id}>
      <Icon size={15} strokeWidth={1.8} aria-hidden="true" />
      {withLabel ? AMENITY_LABELS[id] || id : <span className="sr-only">{AMENITY_LABELS[id] || id}</span>}
    </span>
  )
}

export function DemoNote({ children }) {
  return <p className="demo-note">{children || 'Demo data: prices, ratings and availability are generated for testing and are not real offers.'}</p>
}
