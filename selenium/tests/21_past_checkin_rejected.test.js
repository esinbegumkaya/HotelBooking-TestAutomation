const { T, run, search, waitVisible, isoDate, assert } = require('./_helpers');

run('21_past_checkin_rejected', async driver => {
  await search(driver, { checkin: isoDate(-1), checkout: isoDate(2) });
  const err = await waitVisible(driver, T('date-error'));
  assert.match(await err.getText(), /cannot be in the past/i);
  assert.match(await driver.getCurrentUrl(), /#\/search/, 'Should stay on the search page');
});
