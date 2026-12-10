const { run, search, futureDates, hotelCards, assert } = require('./_helpers');

// "izmir", "IZMIR" and "İzmir" must return the same hotels.
run('13_city_search_ignores_diacritics', async driver => {
  const ids = [];
  for (const city of ['İzmir', 'izmir', 'IZMIR']) {
    await search(driver, { ...futureDates(), city });
    const cards = await hotelCards(driver);
    assert.ok(cards.length > 0, `No results for "${city}"`);
    assert.ok(cards.every(c => c.city === 'İzmir'), `"${city}" returned hotels outside İzmir`);
    ids.push(cards.map(c => c.id).sort((a, b) => a - b).join(','));
  }
  assert.equal(new Set(ids).size, 1, 'Spelling variants returned different hotel sets');
});
