const { T, run, search, futureDates, waitVisible, hotelCards, assert } = require('./_helpers');

run('20_unknown_city_empty_state', async driver => {
  await search(driver, { ...futureDates(), city: 'Trabzon' });
  const empty = await waitVisible(driver, T('empty-results'));
  assert.match(await empty.getText(), /no hotels found/i);
  assert.equal((await hotelCards(driver)).length, 0);
});
