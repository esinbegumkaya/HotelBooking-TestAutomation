# Test case matrix

Every automated check in the repository, grouped by layer. "Evidence" names the file that implements it. Actual results come from each execution and are not pre-filled here; see [test evidence](test-evidence/README.md) for dated runs.

## Browser (Selenium WebDriver, Chrome)

| ID | Type | Preconditions | Action | Expected result | Evidence |
| --- | --- | --- | --- | --- | --- |
| UI-01 | Positive | UI and API running | Search İstanbul, select a hotel, enter valid guest details, confirm | Confirmation page with a non-empty reservation ID; test booking deleted | `selenium/tests/01_*` |
| UI-02 | Negative | UI running | Check-out before check-in | "Check-out date must be after check-in date." | `02_*` |
| UI-03 | Boundary | UI running | Same check-in and check-out day | Same "after" message; no navigation | `03_*` |
| UI-04 | State | Results visible | Browser back | Search page, city input empty | `04_*` |
| UI-05 | State | Results visible | Refresh the page | Hotels load again (waits for the refetch) | `05_*` |
| UI-06 | Negative | Booking form | Submit with empty fields | "Please fill all fields." | `06_*` |
| UI-07 | Negative | Booking form | Malformed email | "Please enter a valid email address." | `07_*` |
| INT-08 | Integration | UI and API running | Book in the UI, `GET /bookings/{id}`, then delete | Stored record matches the form input | `08_*` |
| INT-09 | Integration | UI and API running | Book twice | Two distinct IDs; both deleted | `09_*` |
| UI-10 | Responsive | Chrome | 390 px viewport search | Hotel names visible | `10_*` |
| UI-11 | Resilience | DevTools available | Block every API request | "Failed to load hotels" shown | `11_*` |
| UI-12 | Data | 6 Antalya hotels in seed | Search Antalya | Every card is in Antalya; count line equals cards shown | `12_*` |
| UI-13 | Data | Seed loaded | Search "İzmir", "izmir", "IZMIR" | Identical hotel sets, all in İzmir | `13_*` |
| UI-14 | Functional | İstanbul results | Sort by price both ways, then by rating | Lists ordered correctly; no hotel added or dropped | `14_*` |
| UI-15 | Functional | İstanbul results | 5-star, then spa, then clear; then 3-star | Filters combine with AND; "of N" shown; clear restores all; 3-star count equals API count, empty state when zero | `15_*` |
| UI-16 | Calculation | Booking page, 2 nights | Pick two different rooms | Total equals room rate × nights; summary shows the picked room | `16_*` |
| UI-17 | Business rule | 4 guests, Antalya | Search, then open a hotel | Only hotels with a 4-person room listed (compared with API); smaller rooms disabled; a fitting room preselected | `17_*` |
| UI-18 | End to end | Booking created through API | Look up by ID and upper-case email, cancel, confirm | "Booking cancelled"; API returns 404 afterwards | `18_*` |
| UI-19 | Security | Booking created through API | Look up with another email, then an unknown ID | Same "No booking matches…" message both times; no details shown; booking still exists | `19_*` |
| UI-20 | Negative | Seed loaded | Search "Trabzon" | Empty state "No hotels found"; zero cards | `20_*` |
| UI-21 | Negative | UI running | Check-in yesterday | "Check-in date cannot be in the past."; stays on search | `21_*` |
| UI-22 | Boundary | UI running | 31 nights, then 30 nights | 31 rejected with "limited to 30 nights"; 30 accepted and shown as 30 nights | `22_*` |
| UI-23 | Accessibility | axe-core installed | Audit home, results, booking, manage pages | No serious or critical WCAG 2.1 A/AA violations | `23_*` |
| UI-24 | Navigation | Seed loaded | Click the Kapadokya destination card | City pre-filled; results only in Kapadokya | `24_*` |

## API contract (`node:test`, `tests/api/contract.test.js`)

| ID | Check |
| --- | --- |
| C-01 | `GET /hotels` → 200, JSON, 35 hotels with id, name, currency TRY and rooms |
| C-02 | `GET /hotels/1` → 200; `GET /hotels/99999` → 404 |
| C-03 | `?cityId=antalya` and `?stars=5` return only matching hotels; unknown city returns `[]` |
| C-04 | `_sort=priceFrom` ascending and descending are ordered |
| C-05 | `priceFrom_lte=10000` returns only cheaper hotels |
| C-06 | `_page`/`_limit` paging: `X-Total-Count: 35`, page sizes 10 and 5, no overlap |
| C-07 | Full-text `q=Kaleiçi` finds Tuvana Hotel |
| C-08 | `GET /cities` returns 6 cities whose `hotelCount` matches `/hotels` |
| C-09 | Booking lifecycle: POST 201 → GET echoes every field → PATCH keeps untouched fields → DELETE 200 → GET 404 |
| C-10 | Two bookings receive distinct IDs; both deleted |
| C-11 | Documents the mock's limitation: reversed dates are accepted by the API (the UI is the guard) |

## API collection (Postman / Newman)

20 requests and 86 assertions in five folders: positive CRUD, negative cases, mock edge cases, supplementary endpoints, and **Catalogue** (full catalogue shape, city filter, price sort, paging header, unknown hotel 404, cities). The edge-case folder deliberately leaves records behind; run `npm run db:reset` afterwards.

## Unit (`ui/tests/booking.test.js`)

16 tests for the pure booking logic: search validation (order, same day, past, 30-night boundary, guest range, malformed dates), night counting across month ends, leap day and DST, email validation, guest-form message order, Turkish-diacritic city matching, price quote, currency formatting, rating labels, filtering, sorting without mutation, room capacity.

## Data integrity (`tests/data-integrity.test.js`)

10 checks on the generated seed: in sync with `data/hotels.source.json`, no bookings, unique IDs and slugs, required fields present, cities and counts consistent, ratings/stars in range, room prices positive and `priceFrom` equal to the cheapest room, every image file exists, no duplicate cover photo within a city, enough spread in the data for sorting and capacity tests.

## Performance

| ID | Preconditions | Action | Expected result | Evidence |
| --- | --- | --- | --- | --- |
| PERF-01 | Local API running | 20 sequential `GET /hotels` | Zero failed requests; p50/p95 reported | `scripts/performance-smoke.js` |
