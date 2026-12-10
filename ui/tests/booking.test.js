import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MESSAGES, MAX_NIGHTS, addDays, filterHotels, formatPrice, isValidEmail, nightsBetween,
  normalizeCity, priceQuote, ratingLabel, roomsForParty, sortHotels, validateGuest, validateSearch
} from '../src/lib/booking.js'

const TODAY = '2027-03-10'
const search = (checkin, checkout, guests = 2) => validateSearch({ checkin, checkout, guests }, TODAY)

test('validateSearch accepts a normal future stay', () => {
  assert.equal(search('2027-04-01', '2027-04-03'), '')
})

test('validateSearch rejects reversed and same-day dates with the "after" message', () => {
  assert.equal(search('2027-04-03', '2027-04-01'), MESSAGES.datesOrder)
  assert.equal(search('2027-04-01', '2027-04-01'), MESSAGES.datesOrder)
})

test('validateSearch rejects missing or malformed dates', () => {
  assert.equal(search('', '2027-04-01'), MESSAGES.datesMissing)
  assert.equal(search('2027-04-01', ''), MESSAGES.datesMissing)
  assert.equal(search('01/04/2027', '2027-04-03'), MESSAGES.datesMissing)
})

test('validateSearch: check-in today is allowed, yesterday is not', () => {
  assert.equal(search(TODAY, addDays(TODAY, 1)), '')
  assert.equal(search(addDays(TODAY, -1), addDays(TODAY, 2)), MESSAGES.datesPast)
})

test(`validateSearch: ${MAX_NIGHTS} nights is the boundary`, () => {
  assert.equal(search('2027-04-01', addDays('2027-04-01', MAX_NIGHTS)), '')
  assert.equal(search('2027-04-01', addDays('2027-04-01', MAX_NIGHTS + 1)), MESSAGES.stayTooLong)
})

test('validateSearch: guest count must be 1 to 4', () => {
  for (const g of [1, 2, 3, 4]) assert.equal(search('2027-04-01', '2027-04-02', g), '', `guests=${g}`)
  for (const g of [0, 5, -1, 2.5, 'two']) assert.equal(search('2027-04-01', '2027-04-02', g), MESSAGES.guests, `guests=${g}`)
})

test('nightsBetween handles month ends, leap days and DST changes', () => {
  assert.equal(nightsBetween('2027-01-31', '2027-02-01'), 1)
  assert.equal(nightsBetween('2028-02-28', '2028-03-01'), 2) // 2028 is a leap year
  assert.equal(nightsBetween('2027-03-27', '2027-03-29'), 2) // EU DST switch weekend
  assert.equal(nightsBetween('2027-04-03', '2027-04-01'), -2)
  assert.equal(nightsBetween('bad', '2027-04-01'), 0)
})

test('isValidEmail', () => {
  for (const ok of ['a@b.co', 'first.last@example.com', ' padded@example.com ', 'x+tag@sub.example.org']) assert.ok(isValidEmail(ok), ok)
  for (const bad of ['', 'invalid-email', 'a@b', '@example.com', 'a b@example.com', 'a@b .com', null]) assert.ok(!isValidEmail(bad), String(bad))
})

test('validateGuest checks blanks before email format', () => {
  assert.equal(validateGuest({ firstname: '', lastname: 'K', email: 'bad' }), MESSAGES.fieldsMissing)
  assert.equal(validateGuest({ firstname: '  ', lastname: 'K', email: 'a@b.co' }), MESSAGES.fieldsMissing)
  assert.equal(validateGuest({ firstname: 'E', lastname: 'K', email: 'bad' }), MESSAGES.emailInvalid)
  assert.equal(validateGuest({ firstname: 'E', lastname: 'K', email: 'e@k.dev' }), '')
})

test('normalizeCity ignores Turkish diacritics and case', () => {
  for (const s of ['İstanbul', 'Istanbul', 'istanbul', ' ISTANBUL ']) assert.equal(normalizeCity(s), 'istanbul')
  assert.equal(normalizeCity('İzmir'), normalizeCity('izmir'))
  assert.equal(normalizeCity('Kapadokya'), 'kapadokya')
})

test('priceQuote multiplies nightly rate by nights and never goes negative', () => {
  assert.deepEqual(priceQuote(12550, 3), { nightly: 12550, nights: 3, total: 37650 })
  assert.equal(priceQuote(12550, -2).total, 0)
  assert.equal(priceQuote(undefined, 2).total, 0)
})

test('formatPrice uses the lira sign and thousands separators', () => {
  assert.equal(formatPrice(145650), '₺145,650')
  assert.equal(formatPrice(0), '₺0')
  assert.equal(formatPrice(99.6), '₺100')
})

test('ratingLabel boundaries', () => {
  assert.equal(ratingLabel(9.5), 'Exceptional')
  assert.equal(ratingLabel(9.49), 'Superb')
  assert.equal(ratingLabel(9), 'Superb')
  assert.equal(ratingLabel(8.5), 'Excellent')
  assert.equal(ratingLabel(8), 'Very good')
  assert.equal(ratingLabel(7.9), 'Good')
})

const hotels = [
  { id: 1, city: 'İstanbul', stars: 5, rating: 9.4, reviewCount: 900, priceFrom: 40000, amenities: ['spa', 'pool'], freeCancellation: true, rooms: [{ capacity: 2 }, { capacity: 3 }] },
  { id: 2, city: 'İstanbul', stars: 4, rating: 8.6, reviewCount: 300, priceFrom: 14000, amenities: ['pool'], freeCancellation: false, rooms: [{ capacity: 2 }] },
  { id: 3, city: 'Antalya', stars: 5, rating: 9.1, reviewCount: 2000, priceFrom: 28000, amenities: ['beach', 'spa'], freeCancellation: true, rooms: [{ capacity: 4 }] }
]

test('filterHotels: city, party size, price, stars, rating, amenities, cancellation', () => {
  const ids = f => filterHotels(hotels, f).map(h => h.id)
  assert.deepEqual(ids({ city: 'istanbul' }), [1, 2])
  assert.deepEqual(ids({ guests: 3 }), [1, 3])
  assert.deepEqual(ids({ guests: 4 }), [3])
  assert.deepEqual(ids({ maxPrice: 30000 }), [2, 3])
  assert.deepEqual(ids({ stars: [5] }), [1, 3])
  assert.deepEqual(ids({ minRating: 9 }), [1, 3])
  assert.deepEqual(ids({ amenities: ['spa', 'pool'] }), [1])
  assert.deepEqual(ids({ freeCancellation: true }), [1, 3])
  assert.deepEqual(ids({ city: 'Trabzon' }), [])
})

test('sortHotels orders by price both ways and by rating, without mutating input', () => {
  const before = hotels.map(h => h.id)
  assert.deepEqual(sortHotels(hotels, 'price-asc').map(h => h.id), [2, 3, 1])
  assert.deepEqual(sortHotels(hotels, 'price-desc').map(h => h.id), [1, 3, 2])
  assert.deepEqual(sortHotels(hotels, 'rating').map(h => h.id), [1, 3, 2])
  assert.deepEqual(hotels.map(h => h.id), before)
  assert.equal(sortHotels(hotels, 'unknown-key').length, 3)
})

test('roomsForParty marks rooms that are too small', () => {
  const rooms = roomsForParty(hotels[0], 3)
  assert.deepEqual(rooms.map(r => r.fits), [false, true])
  assert.deepEqual(roomsForParty(null, 2), [])
})
