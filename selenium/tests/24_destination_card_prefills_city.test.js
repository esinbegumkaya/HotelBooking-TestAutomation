const { T, run, waitVisible, type, click, isoDate, hotelCards, assert, BASE_URL, By } = require('./_helpers');

// Clicking a destination on the home page carries the city into the search form and through to results.
run('24_destination_card_prefills_city', async driver => {
  await driver.get(BASE_URL);
  const card = await waitVisible(driver, By.css('[data-testid="destination-card"][data-city="Kapadokya"]'));
  await card.click();

  const city = await waitVisible(driver, T('city-input'));
  await driver.wait(async () => (await city.getAttribute('value')) === 'Kapadokya', 5000, 'City was not pre-filled');

  await type(driver, T('checkin-input'), isoDate(20));
  await type(driver, T('checkout-input'), isoDate(22));
  await click(driver, T('search-btn'));
  const cards = await hotelCards(driver);
  assert.ok(cards.length > 0 && cards.every(c => c.city === 'Kapadokya'));
});
