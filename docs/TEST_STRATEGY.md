# Test strategy

**Objective:** Validate the hotel booking flow at the API, UI, and cross-layer boundaries. The project is an automation demonstration, not a production booking platform.

## Environments

- Local UI: `http://localhost:5173` (set using `BASE_URL`).
- Local API: `http://localhost:3001` (set using `API_URL`; Vite uses `VITE_API_URL`).
- Public Render environment is demo-only; destructive tests should target a disposable local environment.

## Approach

1. **Data integrity:** the seed in `api/seed.json` is regenerated from `data/hotels.source.json` and checked for consistency (IDs, cities, prices, images) before anything runs.
2. **Unit:** pure booking logic in `ui/src/lib/booking.js` (validation, nights, prices, filters, sorting) is tested without a browser.
3. **API:** Newman runs the Postman collection; `node:test` contract tests check response shape, filtering, sorting, paging and the booking lifecycle.
4. **Browser:** Selenium runs each numbered scenario in a fresh Chrome instance with `data-testid` locators and dynamic dates. Tests arrange data through the API where that is faster and more reliable than clicking, and assert through the API where the UI could hide a problem.
5. **Accessibility:** axe-core audits the main pages; serious and critical WCAG 2.1 A/AA issues fail the build.
6. **Cross-layer:** tests verify real server-side records and delete what they create.
7. **CI:** starts disposable services from a clean seed, waits for HTTP health, runs every layer and uploads the evidence.

## Exit criteria

- UI build successful; local API returns hotels; all automated assertions pass.
- Any failure is visible as an exit code, logs, a JUnit result and, when browser capture succeeds, a screenshot.
- No claim of 100% production coverage or production security validation.

## Risks

- JSON Server accepts certain invalid payloads by design.
- The Postman edge-case folder leaves bookings in `api/db.json` on purpose; run `npm run db:reset` to restore the seed.
- The API outage test (UI-11) blocks `API_URL`; it must name the same host as the UI's `VITE_API_URL`.
- Prices, ratings and availability are generated demo data attached to real hotel names; they are labelled as such in the UI.
- External CI/browser versions can vary; browser failures need a reproducible run.
- Existing mock data may contain manually created bookings.

## Defect report template

ID; environment; build/commit; preconditions; steps; expected behavior; actual behavior; severity; reproducibility; screenshot/log; linked test ID.
