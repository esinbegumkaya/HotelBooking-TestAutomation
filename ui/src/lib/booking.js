// Pure booking logic shared by the pages and covered by unit tests (ui/tests).
// Nothing in here touches the DOM, the network or storage.

export const MAX_NIGHTS = 30
export const MAX_GUESTS = 4

export const MESSAGES = {
  datesMissing: 'Check-out date must be after check-in date.',
  datesOrder: 'Check-out date must be after check-in date.',
  datesPast: 'Check-in date cannot be in the past.',
  stayTooLong: `Stays are limited to ${MAX_NIGHTS} nights.`,
  guests: `Choose between 1 and ${MAX_GUESTS} guests.`,
  fieldsMissing: 'Please fill all fields.',
  emailInvalid: 'Please enter a valid email address.',
  noHotel: 'Please select a hotel first.',
  roomCapacity: 'The selected room does not fit your party size.'
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim())
}

// "İstanbul", "Istanbul" and "istanbul" all match.
export function normalizeCity(city) {
  return String(city || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ı/g, 'i')
    .toLowerCase()
    .trim()
}

// Dates are ISO yyyy-mm-dd strings, compared at UTC noon to avoid DST surprises.
const toDay = iso => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return null
  const d = new Date(iso + 'T12:00:00Z')
  return Number.isNaN(d.getTime()) ? null : d
}

export function todayISO(now = new Date()) {
  const y = now.getFullYear(), m = String(now.getMonth() + 1).padStart(2, '0'), d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDays(iso, days) {
  const d = toDay(iso)
  if (!d) return ''
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function nightsBetween(checkin, checkout) {
  const a = toDay(checkin), b = toDay(checkout)
  if (!a || !b) return 0
  return Math.round((b - a) / 86400000)
}

// Returns '' when the search is valid, otherwise the message to show.
export function validateSearch({ checkin, checkout, guests = 2 }, today = todayISO()) {
  if (!toDay(checkin) || !toDay(checkout)) return MESSAGES.datesMissing
  const nights = nightsBetween(checkin, checkout)
  if (nights <= 0) return MESSAGES.datesOrder
  if (checkin < today) return MESSAGES.datesPast
  if (nights > MAX_NIGHTS) return MESSAGES.stayTooLong
  const g = Number(guests)
  if (!Number.isInteger(g) || g < 1 || g > MAX_GUESTS) return MESSAGES.guests
  return ''
}

export function validateGuest({ firstname, lastname, email }) {
  if (!String(firstname || '').trim() || !String(lastname || '').trim() || !String(email || '').trim()) return MESSAGES.fieldsMissing
  if (!isValidEmail(email)) return MESSAGES.emailInvalid
  return ''
}

export function priceQuote(pricePerNight, nights) {
  const n = Math.max(0, Number(nights) || 0)
  const nightly = Math.max(0, Number(pricePerNight) || 0)
  return { nightly, nights: n, total: nightly * n }
}

export function formatPrice(amount) {
  return '₺' + Math.round(Number(amount) || 0).toLocaleString('en-US')
}

export function ratingLabel(score) {
  if (score >= 9.5) return 'Exceptional'
  if (score >= 9) return 'Superb'
  if (score >= 8.5) return 'Excellent'
  if (score >= 8) return 'Very good'
  return 'Good'
}

export function roomsForParty(hotel, guests) {
  return (hotel?.rooms || []).map(r => ({ ...r, fits: r.capacity >= Number(guests || 1) }))
}

export const DEFAULT_FILTERS = { maxPrice: null, stars: [], minRating: 0, amenities: [], freeCancellation: false }

export function filterHotels(hotels, { city, guests = 1, ...f } = {}) {
  const filters = { ...DEFAULT_FILTERS, ...f }
  const wanted = normalizeCity(city)
  return (hotels || []).filter(h => {
    if (wanted && normalizeCity(h.city) !== wanted) return false
    if ((h.rooms || []).length && !h.rooms.some(r => r.capacity >= Number(guests))) return false
    if (filters.maxPrice != null && h.priceFrom > filters.maxPrice) return false
    if (filters.stars.length && !filters.stars.includes(h.stars)) return false
    if (filters.minRating && h.rating < filters.minRating) return false
    if (filters.amenities.length && !filters.amenities.every(a => (h.amenities || []).includes(a))) return false
    if (filters.freeCancellation && !h.freeCancellation) return false
    return true
  })
}

export const SORTS = {
  recommended: { label: 'Recommended', fn: (a, b) => (b.rating * Math.log10(b.reviewCount + 10)) - (a.rating * Math.log10(a.reviewCount + 10)) || a.id - b.id },
  'price-asc': { label: 'Price: low to high', fn: (a, b) => a.priceFrom - b.priceFrom || a.id - b.id },
  'price-desc': { label: 'Price: high to low', fn: (a, b) => b.priceFrom - a.priceFrom || a.id - b.id },
  rating: { label: 'Guest rating', fn: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount || a.id - b.id }
}

export function sortHotels(hotels, key = 'recommended') {
  const s = SORTS[key] || SORTS.recommended
  return [...(hotels || [])].sort(s.fn)
}

export const AMENITY_LABELS = {
  wifi: 'Free Wi-Fi', pool: 'Pool', spa: 'Spa', gym: 'Fitness centre', breakfast: 'Breakfast',
  parking: 'Parking', beach: 'Beach access', restaurant: 'Restaurant', bar: 'Bar',
  'room-service': 'Room service', 'airport-shuttle': 'Airport shuttle', family: 'Family friendly',
  'pet-friendly': 'Pet friendly', accessible: 'Accessible rooms', terrace: 'Terrace',
  'meeting-rooms': 'Meeting rooms'
}
