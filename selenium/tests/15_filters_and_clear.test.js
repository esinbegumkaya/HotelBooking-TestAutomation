const { T, run, click, search, futureDates, hotelCards, resultsCount, waitVisible, assert, API_URL } = require('./_helpers');

run('15_filters_and_clear', async driver => {
  await search(driver, futureDates());
  const all = await hotelCards(driver);

  // Amenity checkboxes are visually replaced by styled boxes, so click the label.
  await click(driver, T('star-filter-5'));
  const fiveStar = await hotelCards(driver);
  assert.ok(fiveStar.length > 0 && fiveStar.length < all.length, 'Star filter should narrow the list');
  assert.ok(fiveStar.every(c => c.stars === 5), 'Non 5-star hotel shown');

  await driver.executeScript(`document.querySelector('[data-testid="amenity-filter-spa"]').closest('label').click()`);
  const spa = await hotelCards(driver);
  assert.ok(spa.every(c => c.stars === 5 && c.amenities.includes('spa')), 'Filters must combine with AND');
  assert.match(await driver.findElement(T('results-count')).getText(), new RegExp(`of ${all.length}`));

  await click(driver, T('clear-filters'));
  assert.equal((await hotelCards(driver)).length, all.length, 'Clear all should restore the full list');
  assert.equal(await resultsCount(driver), all.length);

  // 3-star filter: the expected count comes from the API, and zero matches must show the empty state.
  const catalogue = await (await fetch(`${API_URL}/hotels?cityId=istanbul&stars=3`)).json();
  await click(driver, T('star-filter-3'));
  const threeStar = await hotelCards(driver);
  assert.equal(threeStar.length, catalogue.length, '3-star result count differs from the API');
  if (catalogue.length === 0) {
    const empty = await waitVisible(driver, T('empty-results'));
    assert.match(await empty.getText(), /no hotels match these filters/i);
  }
});
