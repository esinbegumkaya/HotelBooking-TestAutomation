const { T, run, click, search, futureDates, hotelCards, waitVisible, assert, API_URL } = require('./_helpers');

// With 4 guests, only hotels that have a room for 4 are listed, and smaller rooms cannot be picked.
run('17_party_size_and_room_capacity', async driver => {
  const catalogue = await (await fetch(`${API_URL}/hotels?cityId=antalya`)).json();
  const expected = catalogue.filter(h => h.rooms.some(r => r.capacity >= 4)).map(h => h.id).sort((a, b) => a - b);

  await search(driver, { ...futureDates(), city: 'Antalya', guests: 4 });
  const shown = (await hotelCards(driver)).map(c => c.id).sort((a, b) => a - b);
  assert.deepEqual(shown, expected, 'Listed hotels do not match those with a 4-person room');

  await click(driver, T('select-hotel-btn'));
  await waitVisible(driver, T('room-option'));
  const states = await driver.executeScript(`
    return [...document.querySelectorAll('[data-testid="room-option"]')].map(o => ({
      capacity: Number(o.dataset.capacity), disabled: o.querySelector('input').disabled, checked: o.querySelector('input').checked }))`);
  for (const s of states) assert.equal(s.disabled, s.capacity < 4, `Room for ${s.capacity} has the wrong enabled state`);
  assert.ok(states.some(s => s.checked && s.capacity >= 4), 'A fitting room should be preselected');
});
