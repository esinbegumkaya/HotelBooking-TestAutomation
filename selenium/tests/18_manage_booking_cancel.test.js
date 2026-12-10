const { T, run, click, type, waitVisible, apiCreateBooking, apiDeleteBooking, assert, BASE_URL, API_URL } = require('./_helpers');

// Arrange through the API, act in the UI, assert through the API.
run('18_manage_booking_cancel', async driver => {
  const booking = await apiCreateBooking({ email: 'manage@example.com', roomName: 'Classic Room' });
  try {
    await driver.get(`${BASE_URL}/#/manage`);
    await type(driver, T('manage-id-input'), String(booking.id));
    await type(driver, T('manage-email-input'), 'MANAGE@example.com'); // email match is case-insensitive
    await click(driver, T('manage-find-btn'));

    const result = await waitVisible(driver, T('manage-result'));
    assert.equal(await result.getAttribute('data-booking-id'), String(booking.id));

    await click(driver, T('cancel-booking-btn'));
    await click(driver, T('confirm-cancel-btn'));
    await waitVisible(driver, T('cancel-success'));

    const after = await fetch(`${API_URL}/bookings/${booking.id}`);
    assert.equal(after.status, 404, 'Cancelled booking still exists in the API');
  } finally {
    await apiDeleteBooking(booking.id);
  }
});
