# Roomly · Hotel Booking Test Automation

[![API and UI automation](https://github.com/esinbegumkaya/HotelBooking-TestAutomation/actions/workflows/ci.yml/badge.svg)](https://github.com/esinbegumkaya/HotelBooking-TestAutomation/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white) ![Selenium](https://img.shields.io/badge/Selenium-WebDriver-43B02A?logo=selenium&logoColor=white) ![Postman](https://img.shields.io/badge/Postman-API_Testing-FF6C37?logo=postman&logoColor=white) ![React](https://img.shields.io/badge/React-18-149ECA?logo=react&logoColor=white) ![axe-core](https://img.shields.io/badge/axe--core-accessibility-663399)

A hotel booking web app built to be tested, and the test suite that tests it. **Roomly** lists 35 real hotels in six Turkish destinations with room types, filters, price breakdowns and a manage-booking flow. Around it sits a four-layer automation suite: unit and data-integrity checks, a Postman collection, API contract tests and 24 Selenium browser scenarios, including an axe-core accessibility audit. Everything runs in GitHub Actions.

Originally an academic Test Automation term project; since rebuilt with a professional UI, a generated dataset and a much wider suite.

🌐 [Live UI](https://hotel-booking-demo-ui.onrender.com) · 🔗 [REST API](https://hotel-booking-api-29et.onrender.com) · ✅ [GitHub Actions](https://github.com/esinbegumkaya/HotelBooking-TestAutomation/actions)

> The hosted demo updates only after this version is pushed and redeployed on Render.

![Roomly home page](docs/screenshots/homepage.webp)

| Search | Results with filters and sorting |
| --- | --- |
| ![Search](docs/screenshots/search.webp) | ![Results](docs/screenshots/hotel-results.webp) |
| **Room choice and price summary** | **Confirmation** |
| ![Booking](docs/screenshots/booking.webp) | ![Confirmation](docs/screenshots/booking-confirmation.webp) |
| **Manage and cancel a booking** | **Destinations** |
| ![Manage booking](docs/screenshots/manage-booking.webp) | ![Destinations](docs/screenshots/destinations.webp) |

## Latest local run (2026-12-10)

| Suite | Result |
| --- | ---: |
| Data integrity and config | **12 / 12** |
| Unit (booking logic) | **16 / 16** |
| Postman via Newman | **20 requests, 86 / 86 assertions** |
| API contract | **11 / 11** |
| Selenium + axe-core | **24 / 24** |

A local `npm run test:ci` run, not a CI result; details, timings and the three defects the new tests caught are in [local execution evidence](docs/test-evidence/LOCAL_TEST_RUN_2026-12-10.md). Check the Actions tab for the CI status of the pushed version.

## What is tested

| Layer | Tools | Coverage |
| --- | --- | --- |
| Data | `node:test` | Seed generated from the source list and in sync; IDs, cities, prices, images and cover photos consistent |
| Unit | `node:test` | Date validation (past, order, 30-night limit), nights across DST and leap days, prices, filters, sorting, email |
| API | Postman + Newman | CRUD, negative and edge cases, catalogue shape, filtering, sorting, paging |
| API contract | `node:test` + fetch | Response shape, `cityId`/`stars` filters, range queries, paging headers, full-text search, booking lifecycle with PATCH |
| UI | Selenium WebDriver (Chrome) | Booking journey, validation, filters and sorting, price maths, party size vs room capacity, manage and cancel, empty states, mobile, API outage |
| Accessibility | axe-core in Selenium | Home, results, booking and manage pages; serious or critical WCAG 2.1 A/AA issues fail the run |
| Integration | Selenium + REST | Data arranged through the API, acted on in the browser, verified and cleaned up through the API |
| CI | GitHub Actions | Clean seed, build, every suite, reports and failure screenshots uploaded |

The full matrix with preconditions and expected results is in [`docs/TEST_CASES.md`](docs/TEST_CASES.md); the approach and risks are in [`docs/TEST_STRATEGY.md`](docs/TEST_STRATEGY.md).

## The data

`data/hotels.source.json` lists 35 real hotels (name, city, district, neighbourhood, type). `scripts/generate-seed.js` turns it into `api/seed.json` with a seeded random generator: room types, nightly rates in TRY, ratings, review counts and amenities. The output is identical on every run, so tests can depend on it, and a unit test fails if the seed drifts from the source.

**Prices, ratings and availability are generated demo data, not real offers.** The UI says so on the results and booking pages and in the footer, and never asks for payment details.

```bash
npm run db:seed    # regenerate api/seed.json and api/db.json from the source list
npm run db:reset   # copy the pristine seed over api/db.json (after tests or manual bookings)
```

The API runs without `--watch`, so it holds the data in memory: stop `npm run dev`, run `db:reset`, then start it again. (With `--watch`, json-server restarts itself when its own writes are detected, which on Windows dropped requests in the middle of test runs.)

## Architecture

```mermaid
flowchart LR
  SRC[data/hotels.source.json] --> GEN[generate-seed.js] --> SEED[(api/seed.json)]
  SEED -- db:reset --> DB[(api/db.json)]
  T[Postman / Newman] --> API[JSON Server :3001]
  C[Contract tests] --> API
  S[Selenium + axe-core / Chrome] --> UI[React + Vite :5173]
  UI --> API
  API --> DB
  CI[GitHub Actions] --> T & C & S
```

## Getting started

Requirements: **Node.js 20+**, npm, Chrome/Chromium.

```bash
npm install
npm ci --prefix api
npm ci --prefix ui
npm ci --prefix selenium
cp ui/.env.example ui/.env      # VITE_API_URL=http://localhost:3001
npm run db:reset
npm run dev                     # API on :3001, UI on :5173
```

Open http://localhost:5173 and keep the terminal open. Run tests from a **second terminal**:

```bash
npm run test:unit         # data integrity, seed check and unit tests (no server needed)
npm run test:api          # Postman collection via Newman
npm run test:contract     # API contract tests
npm run test:ui           # 24 Selenium scenarios with HTML/JSON/JUnit reports
npm run test:all          # Newman, contract and Selenium
npm run test:ci           # everything, in CI order
npm run test:performance  # 20 sequential local API requests, p50/p95
```

Environment overrides (PowerShell shown; use `export` on macOS/Linux):

```powershell
$env:BASE_URL="http://localhost:5173"
$env:API_URL="http://localhost:3001"   # must name the same host as VITE_API_URL
$env:HEADLESS="0"                       # watch the browser
npm run test:ui
```

If your Chrome and ChromeDriver are installed separately, `CHROME_BIN`, `CHROMEDRIVER_PATH` and `CHROMEDRIVER_ARGS` point the suite at them. **Do not run write or delete tests against a shared public deployment.**

### Test artifacts

The Selenium runner writes `selenium/artifacts/report.html`, `results.json` and `junit.xml`, plus a screenshot for each failure. Newman writes `artifacts/postman-junit.xml`. CI uploads all of them. Generated files are gitignored.

## REST endpoints

| Method | Resource | Notes |
| --- | --- | --- |
| GET | `/hotels` | Supports `cityId`, `stars`, `priceFrom_lte`, `_sort`, `_order`, `_page`, `_limit`, `q` |
| GET | `/hotels/{id}` | Includes rooms and gallery |
| GET | `/cities` | Destinations with hotel counts |
| GET / POST | `/bookings` | |
| GET / PUT / PATCH / DELETE | `/bookings/{id}` | |

`json-server` is a **mock**, not a booking backend: it does not enforce business rules. The UI rejects past, reversed, same-day and over-30-night stays; the API accepts them, and contract test C-11 pins that behaviour on purpose.

## Design

The UI was redesigned from scratch: a caravanserai-arch brand mark that also frames the destination photos, İznik teal with saffron accents, Newsreader for headings and Figtree for the interface (both self-hosted), Lucide line icons instead of emoji, and layouts that hold up from 390 px phones to wide desktops. Every interactive element keeps a stable `data-testid`, so the visual redesign did not break a single existing test.

## Project layout

```text
data/                    Curated source list of hotels and cities
scripts/                 Seed generator, Newman runner, performance smoke
api/                     JSON Server mock, seed.json and working db.json
ui/src/lib/              Pure booking logic (unit tested) and API client
ui/src/pages/            Home, Search, Results, Booking, Confirmation, Manage
ui/public/img/           Photography (WebP)
ui/tests/                Unit tests
tests/                   Data-integrity and config checks
tests/api/               API contract tests
postman/                 Collection and environment
selenium/tests/          24 numbered browser scenarios and shared helpers
.github/workflows/ci.yml Automated checks
docs/                    Test strategy, case matrix, dated evidence, screenshots
```

## Limitations

- No authentication, payments or production-grade persistence; the manage page checks reservation ID plus email only.
- The Postman edge-case folder leaves bookings behind by design; reset the database afterwards.
- The performance smoke is 20 sequential local requests, not a load test.
- Browser versions vary between machines; a failure needs a reproducible run and its screenshot.

## Credits

Photography from [Unsplash](https://unsplash.com), used under the Unsplash License. Hotel names and locations refer to real places for realism; all commercial data is generated.

## Author

**Esin Begüm Kaya** · B.Sc. Computer Engineering · Minor in Management Engineering · [GitHub](https://github.com/esinbegumkaya)
