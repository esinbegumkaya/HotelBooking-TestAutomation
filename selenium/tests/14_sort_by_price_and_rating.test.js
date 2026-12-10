const { T, run, search, futureDates, hotelCards, selectOption, assert } = require('./_helpers');

const nonDecreasing = list => list.every((v, i) => i === 0 || list[i - 1] <= v);
const nonIncreasing = list => list.every((v, i) => i === 0 || list[i - 1] >= v);

run('14_sort_by_price_and_rating', async driver => {
  await search(driver, futureDates()); // İstanbul has 10 hotels with a wide price range
  const before = await hotelCards(driver);

  await selectOption(driver, T('sort-select'), 'price-asc');
  const asc = (await hotelCards(driver)).map(c => c.price);
  assert.ok(nonDecreasing(asc), `Not sorted low to high: ${asc}`);

  await selectOption(driver, T('sort-select'), 'price-desc');
  const desc = (await hotelCards(driver)).map(c => c.price);
  assert.ok(nonIncreasing(desc), `Not sorted high to low: ${desc}`);

  await selectOption(driver, T('sort-select'), 'rating');
  const ratings = (await hotelCards(driver)).map(c => c.rating);
  assert.ok(nonIncreasing(ratings), `Not sorted by rating: ${ratings}`);

  assert.equal(asc.length, before.length, 'Sorting must not add or drop hotels');
});
