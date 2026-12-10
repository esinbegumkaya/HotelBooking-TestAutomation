const { T, run, search, waitVisible, isoDate, assert } = require('./_helpers');

// 30 nights is allowed, 31 is not.
run('22_stay_length_boundary', async driver => {
  await search(driver, { checkin: isoDate(10), checkout: isoDate(41) });
  assert.match(await (await waitVisible(driver, T('date-error'))).getText(), /limited to 30 nights/i);

  await search(driver, { checkin: isoDate(10), checkout: isoDate(40) });
  await waitVisible(driver, T('hotel-name'));
  assert.match(await driver.findElement(T('trip-summary')).getText(), /30 nights/);
});
