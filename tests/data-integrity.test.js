// Static checks on the generated database. No server needed.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const seed = JSON.parse(fs.readFileSync(path.join(root, 'api', 'seed.json'), 'utf8'));
const { hotels, cities } = seed;

test('seed file is in sync with data/hotels.source.json', () => {
  execFileSync(process.execPath, [path.join(root, 'scripts', 'generate-seed.js'), '--check'], { stdio: 'pipe' });
});

test('seed starts with no bookings', () => {
  assert.deepEqual(seed.bookings, []);
});

test('hotel ids and slugs are unique', () => {
  assert.equal(new Set(hotels.map(h => h.id)).size, hotels.length);
  assert.equal(new Set(hotels.map(h => h.slug)).size, hotels.length);
});

test('every hotel has the fields the UI and API tests rely on', () => {
  const required = ['id', 'slug', 'name', 'city', 'cityId', 'district', 'neighbourhood', 'type', 'stars', 'rating',
    'reviewCount', 'priceFrom', 'currency', 'amenities', 'image', 'gallery', 'rooms', 'demo'];
  for (const h of hotels) for (const k of required) assert.ok(h[k] !== undefined && h[k] !== '', `${h.name} is missing ${k}`);
});

test('every hotel belongs to a known city and city counts match', () => {
  const byId = Object.fromEntries(cities.map(c => [c.id, c]));
  for (const h of hotels) {
    assert.ok(byId[h.cityId], `${h.name}: unknown cityId ${h.cityId}`);
    assert.equal(h.city, byId[h.cityId].name, `${h.name}: city name does not match its cityId`);
  }
  for (const c of cities) assert.equal(c.hotelCount, hotels.filter(h => h.cityId === c.id).length, `${c.name} hotelCount`);
});

test('ratings, stars and review counts are in range', () => {
  for (const h of hotels) {
    assert.ok(h.rating >= 0 && h.rating <= 10, `${h.name} rating ${h.rating}`);
    assert.ok(Number.isInteger(h.stars) && h.stars >= 1 && h.stars <= 5, `${h.name} stars ${h.stars}`);
    assert.ok(Number.isInteger(h.reviewCount) && h.reviewCount > 0, `${h.name} reviewCount`);
  }
});

test('room data is consistent: positive prices, capacity 1-4, priceFrom is the cheapest room', () => {
  for (const h of hotels) {
    assert.ok(h.rooms.length >= 2, `${h.name} should offer at least two room types`);
    assert.equal(new Set(h.rooms.map(r => r.id)).size, h.rooms.length, `${h.name} room ids`);
    for (const r of h.rooms) {
      assert.ok(r.pricePerNight > 0 && r.pricePerNight % 50 === 0, `${h.name} / ${r.name} price ${r.pricePerNight}`);
      assert.ok(r.capacity >= 1 && r.capacity <= 4, `${h.name} / ${r.name} capacity`);
      assert.ok(r.sizeSqm > 10, `${h.name} / ${r.name} size`);
    }
    assert.equal(h.priceFrom, Math.min(...h.rooms.map(r => r.pricePerNight)), `${h.name} priceFrom`);
    assert.equal(h.freeCancellation, h.rooms.some(r => r.refundable), `${h.name} freeCancellation`);
  }
});

test('every referenced image exists in ui/public', () => {
  const refs = new Set([...cities.map(c => c.image), ...hotels.flatMap(h => [h.image, ...h.gallery])]);
  for (const ref of refs) assert.ok(fs.existsSync(path.join(root, 'ui', 'public', ref)), `missing image ${ref}`);
});

test('no two hotels in the same city share a cover photo', () => {
  for (const c of cities) {
    const covers = hotels.filter(h => h.cityId === c.id).map(h => h.image);
    assert.equal(new Set(covers).size, covers.length, `${c.name} has duplicate covers`);
  }
});

test('the dataset covers several cities and a spread of prices for filter tests', () => {
  assert.ok(cities.length >= 6);
  assert.ok(hotels.length >= 30);
  const prices = hotels.map(h => h.priceFrom);
  assert.ok(Math.max(...prices) / Math.min(...prices) > 5, 'price range too narrow to test sorting and price filters');
  assert.ok(hotels.some(h => h.rooms.some(r => r.capacity >= 4)), 'need at least one room for 4 guests');
  assert.ok(hotels.some(h => h.rooms.every(r => r.capacity < 4)), 'need hotels that cannot host 4 guests');
});
