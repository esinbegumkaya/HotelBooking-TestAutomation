const { T, run, click, type, waitVisible, apiCreateBooking, apiDeleteBooking, assert, BASE_URL, API_URL } = require('./_helpers');

// A reservation ID alone must not reveal or cancel someone else's booking.
run('19_manage_booking_wrong_email', async driver => {
  const booking = await apiCreateBooking({ email: 'owner@example.com' });
  try {
    await driver.get(`${BASE_URL}/#/manage`);
    await type(driver, T('manage-id-input'), String(booking.id));
    await type(driver, T('manage-email-input'), 'someone-else@example.com');
    await click(driver, T('manage-find-btn'));
    const err = await waitVisible(driver, T('manage-error'));
    await driver.wait(async () => /no booking matches/i.test(await err.getText()), 10000);
    assert.equal((await driver.findElements(T('manage-result'))).length, 0, 'Booking details leaked');

    // Unknown ID gives the same message, so IDs cannot be probed.
    await type(driver, T('manage-id-input'), '999999');
    await type(driver, T('manage-email-input'), 'owner@example.com');
    await click(driver, T('manage-find-btn'));
    await driver.wait(async () => /no booking matches/i.test(await err.getText()), 10000);

    assert.equal((await fetch(`${API_URL}/bookings/${booking.id}`)).status, 200, 'Booking must still exist');
  } finally {
    await apiDeleteBooking(booking.id);
  }
});
