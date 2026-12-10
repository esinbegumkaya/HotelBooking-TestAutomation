const { T, run, click, search, futureDates, waitVisible, assert, By } = require('./_helpers');

// The total on the booking page must equal nightly rate x nights for whichever room is picked.
run('16_price_breakdown', async driver => {
  const d = futureDates(); // 2 nights
  await search(driver, d);
  await waitVisible(driver, T('hotel-name'));
  await click(driver, T('select-hotel-btn'));
  await waitVisible(driver, T('room-option'));

  const rooms = await driver.findElements(T('room-option'));
  assert.ok(rooms.length >= 2, 'Expected several room types');

  for (const room of rooms.slice(0, 2)) {
    await room.click();
    const price = Number(await room.getAttribute('data-price'));
    await driver.wait(async () => Number(await driver.findElement(T('booking-total')).getAttribute('data-total')) === price * 2, 5000,
      `Total did not update to ${price * 2}`);
    const name = await room.findElement(By.css('strong')).getText();
    assert.equal(await driver.findElement(T('summary-room')).getText(), name, 'Summary shows a different room');
  }
});
