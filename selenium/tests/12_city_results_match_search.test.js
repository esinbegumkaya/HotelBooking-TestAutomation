const { run, search, futureDates, hotelCards, resultsCount, assert } = require('./_helpers');

// Every card belongs to the searched city and the count line agrees with the list.
run('12_city_results_match_search', async driver => {
  await search(driver, { ...futureDates(), city: 'Antalya' });
  const cards = await hotelCards(driver);
  assert.ok(cards.length > 0, 'Expected Antalya hotels');
  for (const c of cards) assert.equal(c.city, 'Antalya', `${c.name} is not in Antalya`);
  assert.equal(await resultsCount(driver), cards.length, 'Results count text does not match the cards shown');
});
