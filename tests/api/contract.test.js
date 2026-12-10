// API contract tests. Needs the mock API running (npm run api); targets API_URL.
// Write tests clean up after themselves, but never point this at a shared deployment.
const test = require('node:test');
const assert = require('node:assert/strict');

const API = (process.env.API_URL || 'http://localhost:3001').replace(/\/$/, '');
const get = async (p) => { const r = await fetch(API + p); return { status: r.status, headers: r.headers, body: r.status === 204 ? null : await r.json() }; };
const send = async (method, p, body) => {
  const r = await fetch(API + p, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const future = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

test('GET /hotels returns the full catalogue with a stable shape', async () => {
  const { status, headers, body } = await get('/hotels');
  assert.equal(status, 200);
  assert.match(headers.get('content-type'), /application\/json/);
  assert.equal(body.length, 35);
  for (const h of body) {
    assert.equal(typeof h.id, 'number');
    assert.equal(typeof h.name, 'string');
    assert.equal(h.currency, 'TRY');
    assert.ok(Array.isArray(h.rooms) && h.rooms.length > 0);
  }
});

test('GET /hotels/:id returns one hotel; unknown id is 404', async () => {
  const one = await get('/hotels/1');
  assert.equal(one.status, 200);
  assert.equal(one.body.id, 1);
  assert.equal((await get('/hotels/99999')).status, 404);
});

test('filtering by cityId and stars', async () => {
  const antalya = await get('/hotels?cityId=antalya');
  assert.equal(antalya.status, 200);
  assert.ok(antalya.body.length > 0);
  assert.ok(antalya.body.every(h => h.cityId === 'antalya'));
  const fiveStar = await get('/hotels?stars=5');
  assert.ok(fiveStar.body.length > 0 && fiveStar.body.every(h => h.stars === 5));
  assert.deepEqual((await get('/hotels?cityId=trabzon')).body, []);
});

test('sorting by price ascending and descending', async () => {
  const asc = (await get('/hotels?_sort=priceFrom&_order=asc')).body.map(h => h.priceFrom);
  const desc = (await get('/hotels?_sort=priceFrom&_order=desc')).body.map(h => h.priceFrom);
  assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
  assert.deepEqual(desc, [...desc].sort((a, b) => b - a));
});

test('range query: priceFrom_lte returns only cheaper hotels', async () => {
  const { body } = await get('/hotels?priceFrom_lte=10000');
  assert.ok(body.length > 0);
  assert.ok(body.every(h => h.priceFrom <= 10000));
});

test('pagination returns X-Total-Count and the requested page size', async () => {
  const p1 = await get('/hotels?_page=1&_limit=10');
  const p4 = await get('/hotels?_page=4&_limit=10');
  assert.equal(p1.headers.get('x-total-count'), '35');
  assert.equal(p1.body.length, 10);
  assert.equal(p4.body.length, 5);
  const ids = new Set([...p1.body, ...(await get('/hotels?_page=2&_limit=10')).body].map(h => h.id));
  assert.equal(ids.size, 20, 'pages must not overlap');
});

test('full-text search with q finds a hotel by a distinctive word', async () => {
  const { body } = await get('/hotels?q=Kaleiçi');
  assert.ok(body.some(h => h.name === 'Tuvana Hotel'));
});

test('GET /cities agrees with the hotel catalogue', async () => {
  const [cities, hotels] = [(await get('/cities')).body, (await get('/hotels')).body];
  assert.equal(cities.length, 6);
  for (const c of cities) assert.equal(c.hotelCount, hotels.filter(h => h.cityId === c.id).length, c.name);
});

test('booking lifecycle: create, read, partial update, delete, then 404', async () => {
  const draft = {
    firstname: 'Contract', lastname: 'Test', email: 'contract@example.com', hotelId: 16,
    checkin: future(40), checkout: future(43), guests: 2, nights: 3,
    roomId: '16-1', roomName: 'Classic Room', pricePerNight: 16400, totalPrice: 49200, currency: 'TRY', status: 'confirmed'
  };
  const created = await send('POST', '/bookings', draft);
  assert.equal(created.status, 201);
  assert.ok(created.body.id !== undefined);
  const id = created.body.id;
  try {
    const read = await get('/bookings/' + id);
    assert.equal(read.status, 200);
    for (const [k, v] of Object.entries(draft)) assert.deepEqual(read.body[k], v, `field ${k}`);

    const patched = await send('PATCH', '/bookings/' + id, { guests: 1, requests: 'Quiet room' });
    assert.equal(patched.status, 200);
    assert.equal(patched.body.guests, 1);
    assert.equal(patched.body.email, draft.email, 'PATCH must keep untouched fields');
  } finally {
    const del = await send('DELETE', '/bookings/' + id);
    assert.equal(del.status, 200);
  }
  assert.equal((await get('/bookings/' + id)).status, 404);
});

test('two bookings get distinct ids', async () => {
  const a = await send('POST', '/bookings', { firstname: 'A', lastname: 'A', email: 'a@example.com', hotelId: 1, checkin: future(50), checkout: future(51) });
  const b = await send('POST', '/bookings', { firstname: 'B', lastname: 'B', email: 'b@example.com', hotelId: 1, checkin: future(50), checkout: future(51) });
  try { assert.notEqual(a.body.id, b.body.id); }
  finally { await send('DELETE', '/bookings/' + a.body.id); await send('DELETE', '/bookings/' + b.body.id); }
});

test('documented mock limitation: the API does not validate business rules', async () => {
  // json-server accepts reversed dates. The UI is the guard; this test pins that known behaviour
  // so a future real backend that rejects it is noticed and the test is updated deliberately.
  const r = await send('POST', '/bookings', { firstname: 'Edge', lastname: 'Case', email: 'edge@example.com', hotelId: 1, checkin: future(10), checkout: future(5) });
  try { assert.equal(r.status, 201); } finally { if (r.body?.id !== undefined) await send('DELETE', '/bookings/' + r.body.id); }
});
