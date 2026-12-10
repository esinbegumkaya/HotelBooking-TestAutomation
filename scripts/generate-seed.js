#!/usr/bin/env node
/*
 * Builds api/db.json (and the pristine copy api/seed.json) from data/hotels.source.json.
 *
 * The source file holds the curated facts: real hotel names, cities, districts and type.
 * Everything commercial (prices, ratings, review counts, room types, amenities) is
 * generated here with a seeded PRNG, so the output is identical on every run and
 * tests can rely on it. These generated values are demo data, not real offers.
 *
 *   node scripts/generate-seed.js            write api/seed.json and api/db.json
 *   node scripts/generate-seed.js --check    exit 1 if api/seed.json is out of date
 */
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const source = JSON.parse(fs.readFileSync(path.join(root, 'data', 'hotels.source.json'), 'utf8'));

// mulberry32: small, fast, deterministic
function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const between = (r, lo, hi) => lo + r() * (hi - lo);
const pick = (r, list) => list[Math.floor(r() * list.length)];
const roundTo = (n, step) => Math.round(n / step) * step;

const slugify = s => s
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/ı/g, 'i').replace(/İ/g, 'i')
  .toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const TYPE_LABEL = {
  palace: 'Palace hotel', historic: 'Historic hotel', city: 'City hotel',
  boutique: 'Boutique hotel', resort: 'Resort', cave: 'Cave hotel'
};

// nightly base rate in TRY by tier (1 = budget ... 5 = luxury)
const TIER_RATE = { 2: [4200, 7000], 3: [7500, 13000], 4: [14000, 24000], 5: [26000, 48000] };
const CITY_FACTOR = { istanbul: 1.15, bodrum: 1.3, kapadokya: 1.0, antalya: 0.95, izmir: 0.8, ankara: 0.75 };

const COVERS = {
  palace:   ['ext-05', 'ext-11', 'ext-02', 'lobby-01'],
  historic: ['lobby-02', 'lobby-01', 'ext-13'],
  city:     ['ext-12', 'ext-09', 'lobby-01', 'ext-02', 'ext-11'],
  boutique: ['ext-14', 'ext-13', 'lobby-02'],
  resort:   ['ext-01', 'ext-04', 'ext-06', 'ext-07', 'ext-08', 'ext-10', 'ext-03'],
  cave:     ['ext-14', 'ext-13', 'city-cappadocia']
};
const ROOMS = ['room-01', 'room-02', 'room-03', 'room-04', 'room-05', 'room-06', 'room-07',
  'room-08', 'room-09', 'room-10', 'room-11', 'room-12', 'room-13'];

const AMENITY_BASE = {
  palace:   ['wifi', 'spa', 'pool', 'gym', 'restaurant', 'bar', 'room-service', 'airport-shuttle'],
  historic: ['wifi', 'restaurant', 'bar', 'room-service', 'breakfast'],
  city:     ['wifi', 'gym', 'restaurant', 'bar', 'parking', 'meeting-rooms'],
  boutique: ['wifi', 'breakfast', 'bar'],
  resort:   ['wifi', 'pool', 'beach', 'spa', 'restaurant', 'bar', 'family', 'parking'],
  cave:     ['wifi', 'breakfast', 'terrace', 'parking']
};
const AMENITY_EXTRA = ['spa', 'pool', 'gym', 'parking', 'airport-shuttle', 'pet-friendly', 'accessible', 'family', 'terrace', 'breakfast'];

function roomsFor(h, r, base) {
  const view = /Bosphorus/.test(h.setting) ? 'Bosphorus View' : (h.type === 'resort' || /seafront|waterfront|bay/i.test(h.setting)) ? 'Sea View' : null;
  const list = [];
  if (h.type === 'cave') {
    list.push({ name: 'Cave Room', bed: 'Queen bed', size: [22, 30], capacity: 2, mult: 1 });
    list.push({ name: 'Deluxe Cave Room', bed: 'King bed', size: [30, 38], capacity: 2, mult: 1.35 });
    list.push({ name: 'Terrace Cave Suite', bed: 'King bed and sofa bed', size: [45, 60], capacity: 3, mult: 1.9 });
  } else {
    list.push({ name: 'Classic Room', bed: pick(r, ['King bed', 'Twin beds']), size: [26, 32], capacity: 2, mult: 1 });
    list.push({ name: view ? `Deluxe ${view} Room` : 'Deluxe Room', bed: 'King bed', size: [34, 42], capacity: 2, mult: view ? 1.45 : 1.25 });
    if (h.type === 'resort') list.push({ name: 'Family Room', bed: 'Two queen beds', size: [45, 55], capacity: 4, mult: 1.6 });
    if (h.tier >= 3) list.push({ name: view ? `${view} Junior Suite` : 'Junior Suite', bed: 'King bed and sofa bed', size: [50, 68], capacity: 3, mult: 2.1 });
  }
  return list.map((t, i) => ({
    id: `${h.id}-${i + 1}`,
    name: t.name,
    bed: t.bed,
    sizeSqm: Math.round(between(r, t.size[0], t.size[1])),
    capacity: t.capacity,
    pricePerNight: roundTo(base * t.mult * between(r, 0.95, 1.05), 50),
    refundable: i === 0 ? true : r() > 0.35,
    breakfastIncluded: h.type === 'boutique' || h.type === 'cave' ? true : r() > 0.5
  }));
}

function build() {
  const cities = source.cities.map(c => ({ ...c, slug: c.id, hotelCount: 0 }));
  const cityById = Object.fromEntries(cities.map(c => [c.id, c]));
  const typeSeen = {};
  const usedCovers = {};
  const hotels = source.hotels.map((src, i) => {
    const id = i + 1;
    const r = prng(9001 + id * 7919);
    const city = cityById[src.city];
    if (!city) throw new Error(`Unknown city "${src.city}" for ${src.name}`);
    city.hotelCount++;
    const h = { ...src, id };
    const [lo, hi] = TIER_RATE[src.tier];
    const base = between(r, lo, hi) * CITY_FACTOR[src.city];
    const rooms = roomsFor(h, r, base);

    // Rotate through the type's photos, skipping any already used in the same city.
    const n = typeSeen[src.type] = (typeSeen[src.type] || 0) + 1;
    const used = usedCovers[src.city] = usedCovers[src.city] || new Set();
    const coverPool = COVERS[src.type];
    const rotated = [...coverPool.slice((n - 1) % coverPool.length), ...coverPool.slice(0, (n - 1) % coverPool.length)];
    const anyExt = Object.values(COVERS).flat();
    const cover = rotated.find(c => !used.has(c)) || anyExt.find(c => !used.has(c)) || rotated[0];
    used.add(cover);
    const gallery = [cover];
    while (gallery.length < 4) { const g = pick(r, ROOMS); if (!gallery.includes(g)) gallery.push(g); }
    if (src.tier >= 4) gallery.push('bath-01');

    const amenities = new Set(AMENITY_BASE[src.type]);
    for (let k = 0; k < 3; k++) if (r() > 0.45) amenities.add(pick(r, AMENITY_EXTRA));
    if (src.tier <= 2) amenities.delete('spa');

    const rating = Math.min(9.8, Math.round(between(r, 7.6, 8.6) * 10 + src.tier * 2.2) / 10);
    const reviewCount = Math.round(between(r, 80, 600) * (src.tier + 1));
    const stars = Math.min(5, Math.max(3, src.tier + (src.type === 'boutique' || src.type === 'cave' ? 1 : 0)));

    return {
      id,
      slug: slugify(src.name),
      name: src.name,
      city: city.name,
      cityId: city.id,
      district: src.district,
      neighbourhood: src.neighbourhood,
      type: src.type,
      typeLabel: TYPE_LABEL[src.type],
      stars,
      setting: src.setting,
      description: `${TYPE_LABEL[src.type]} in ${src.neighbourhood}, ${src.district}. ${src.setting}.`,
      rating,
      reviewCount,
      priceFrom: Math.min(...rooms.map(x => x.pricePerNight)),
      currency: 'TRY',
      freeCancellation: rooms.some(x => x.refundable),
      checkInTime: '15:00',
      checkOutTime: src.type === 'resort' ? '11:00' : '12:00',
      amenities: [...amenities].sort(),
      image: `/img/${cover}.webp`,
      gallery: gallery.map(g => `/img/${g}.webp`),
      rooms,
      demo: true
    };
  });
  return { cities, hotels, bookings: [] };
}

const db = build();
const text = JSON.stringify(db, null, 2) + '\n';
const seedPath = path.join(root, 'api', 'seed.json');

if (process.argv.includes('--check')) {
  const current = fs.existsSync(seedPath) ? fs.readFileSync(seedPath, 'utf8') : '';
  if (current !== text) { console.error('api/seed.json is out of date. Run: npm run db:seed'); process.exit(1); }
  console.log('api/seed.json is up to date.');
} else {
  fs.writeFileSync(seedPath, text);
  fs.writeFileSync(path.join(root, 'api', 'db.json'), text);
  console.log(`Wrote ${db.hotels.length} hotels in ${db.cities.length} cities to api/seed.json and api/db.json`);
}
