# Local test execution evidence — 2026-12-10

**Command:** `npm run test:ci` (unit → Newman → API contract → Selenium), started 2026-12-10 16:31 UTC, exit code 0.

**Environment:** Linux container, Node.js 22.23.5, Google Chrome for Testing 158. The available ChromeDriver was version 147, so the run used the suite's optional overrides `CHROMEDRIVER_PATH`, `CHROMEDRIVER_ARGS=--disable-build-check` and `CHROME_BIN`. On a normal machine or in GitHub Actions these are not needed. Services: API `http://localhost:3001` reset from `api/seed.json` before the run, UI `http://localhost:5173` (Vite dev server). This is a local run, not a CI result.

## Summary

| Suite | Result |
| --- | ---: |
| Data integrity and config (`tests/*.test.js`) | 12 / 12 passed |
| Unit (`ui/tests/booking.test.js`) | 16 / 16 passed |
| Newman (Postman collection) | 20 requests, 86 / 86 assertions passed, mean response 6 ms |
| API contract (`tests/api/contract.test.js`) | 11 / 11 passed |
| Selenium (Chrome, headless) | 24 / 24 passed |

## Selenium timings

| Test | Status | Duration |
| --- | :---: | ---: |
| 01_bookingFlow_happyPath | PASS | 1932 ms |
| 02_invalidDate_showsError | PASS | 1011 ms |
| 03_sameDayBooking_allowed | PASS | 1027 ms |
| 04_backNavigation_stateReset | PASS | 1372 ms |
| 05_refresh_results_stillWorks | PASS | 1423 ms |
| 06_blank_fields | PASS | 1498 ms |
| 07_invalid_email | PASS | 1955 ms |
| 08_booking_api_integration | PASS | 1755 ms |
| 09_consecutive_bookings | PASS | 4147 ms |
| 10_mobile_viewport | PASS | 1204 ms |
| 11_api_unavailable | PASS | 1034 ms |
| 12_city_results_match_search | PASS | 1506 ms |
| 13_city_search_ignores_diacritics | PASS | 2645 ms |
| 14_sort_by_price_and_rating | PASS | 1543 ms |
| 15_filters_and_clear | PASS | 1624 ms |
| 16_price_breakdown | PASS | 1617 ms |
| 17_party_size_and_room_capacity | PASS | 1861 ms |
| 18_manage_booking_cancel | PASS | 1005 ms |
| 19_manage_booking_wrong_email | PASS | 1307 ms |
| 20_unknown_city_empty_state | PASS | 1141 ms |
| 21_past_checkin_rejected | PASS | 978 ms |
| 22_stay_length_boundary | PASS | 1409 ms |
| 23_accessibility_axe | PASS | 2201 ms |
| 24_destination_card_prefills_city | PASS | 1170 ms |

## Defects found while extending the suite

| ID | Found by | Description | Resolution |
| --- | --- | --- | --- |
| D-01 | Baseline run of UI-05 | The refresh test counted hotel names immediately after reload, before the list was fetched again, so it failed intermittently. | Test now waits for the list before asserting. |
| D-02 | UI-23 (axe-core) | Star ratings used `aria-label` on a `span` without a role (`aria-prohibited-attr`, serious, 10 nodes on the results page), so screen readers ignored the label. | Added `role="img"`; audit now reports no violations. |
| D-04 | First run on Windows 11 (PowerShell 5.1) | Three contract tests and UI-06 failed with `other side closed` / `ECONNREFUSED`. `json-server --watch` watches its own data folder and, when it reads `db.json` mid-write, destroys and restarts the server; Windows file events made this race frequent. | API now starts without `--watch`; reset the data with the server stopped. Full suite re-run: all green. |
| D-03 | UI-11 during setup | The API-outage test blocks `API_URL`; if `API_URL` and the UI's `VITE_API_URL` name the same server differently (`localhost` vs `127.0.0.1`), requests are not blocked and the test fails. | Documented in the README; CI sets both to the same value. |

After the run the Postman edge-case folder had left 5 bookings in `api/db.json`, as designed; Selenium and contract tests left none. `npm run db:reset` restores the seed.
