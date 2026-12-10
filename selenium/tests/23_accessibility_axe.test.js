const fs = require('node:fs');
const { T, run, click, search, futureDates, waitVisible, assert, BASE_URL } = require('./_helpers');

// Runs axe-core on each step of the booking flow and fails on serious or critical issues.
const axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

async function audit(driver, label) {
  await driver.executeScript(axeSource);
  const result = await driver.executeAsyncScript(`
    const done = arguments[arguments.length - 1];
    axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } })
      .then(r => done(r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help }))))
      .catch(e => done([{ id: 'axe-error', impact: 'critical', nodes: 0, help: String(e) }]));
  `);
  const blocking = result.filter(v => v.impact === 'serious' || v.impact === 'critical');
  for (const v of result) console.log(`  [${label}] ${v.impact} ${v.id} (${v.nodes}): ${v.help}`);
  assert.deepEqual(blocking, [], `${label}: serious/critical accessibility violations`);
}

run('23_accessibility_axe', async driver => {
  await driver.get(BASE_URL);
  await waitVisible(driver, T('destination-card'));
  await audit(driver, 'home');

  await search(driver, futureDates());
  await waitVisible(driver, T('hotel-name'));
  await audit(driver, 'results');

  await click(driver, T('select-hotel-btn'));
  await waitVisible(driver, T('room-option'));
  await audit(driver, 'booking');

  await driver.get(`${BASE_URL}/#/manage`);
  await waitVisible(driver, T('manage-find-btn'));
  await audit(driver, 'manage');
});
