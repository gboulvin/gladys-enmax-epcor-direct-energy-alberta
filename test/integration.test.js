import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { readFile } from 'node:fs/promises';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';
import { buildDiscoveredDevices, createPoller } from '../src/devices/index.js';
import { floatingPrice, poolToKwh, snapshot, toCalendarEntries } from '../src/pricing.js';
import { refreshPrices, resetState, state } from '../src/prices.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { WIDGETS } from '../src/widgets.js';
import { currentPrice, priceIntervals } from '../src/energy.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ api_key: 'k', adder: 2, rolr_rate: 10, spike_threshold: 30 });
const NOW = new Date('2026-12-17T07:10:00Z');

// Hourly pool prices ($/MWh) by UTC hour, for the fake AESO.
const makeFetch = (prices) => async () => ({
  ok: true,
  json: async () => ({
    return: {
      'Pool Price Report': Object.entries(prices).map(([hour, price]) => ({
        begin_datetime_utc: `2026-12-17 ${hour}:00`,
        pool_price: price,
        forecast_pool_price: null,
      })),
    },
  }),
});

const fakeGladys = () => createFakeGladys({ energyCalendars: { 'spot-ab': [] } });

test('normalizeConfig coerces strings and falls back to defaults', () => {
  const c = normalizeConfig({ adder: '1.5', rolr_rate: 'abc' });
  assert.equal(c.adder, 1.5);
  assert.equal(c.rolr_rate, DEFAULT_CONFIG.rolr_rate);
});

test('price maths: $/MWh to CAD/kWh, margin in cents', () => {
  assert.equal(poolToKwh(45), 0.045);
  assert.equal(floatingPrice(0.045, 2), 0.065);
});

test('the discovery payload is accepted by Gladys', async () => {
  const g = createFakeGladys();
  await g.publishDiscoveredDevices(buildDiscoveredDevices(g, config));
  assert.equal(g.fake.discoveredDevices.length, 1);
  for (const f of g.fake.discoveredDevices[0].features) {
    for (const k of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(f[k], undefined, `${f.name}.${k}`);
    }
    assert.ok(f.min <= f.max);
  }
});

test('calendar entries cover two half-hour slots per hour', () => {
  const entries = toCalendarEntries([{ start: new Date('2026-12-17T07:00:00Z'), price: 50 }]);
  assert.deepEqual(entries, [
    { starts_at: '2026-12-17T07:00:00.000Z', price: 0.05 },
    { starts_at: '2026-12-17T07:30:00.000Z', price: 0.05 },
  ]);
});

test('refreshPrices feeds the calendar and publishes the states', async () => {
  resetState();
  const g = fakeGladys();
  const hours = await refreshPrices(g, config, {
    fetchImpl: makeFetch({ '07': '50', '08': '60' }),
    now: NOW,
  });
  assert.equal(hours, 2);
  assert.equal(g.fake.energyCalendars['spot-ab'].length, 4);
  assert.equal(state.last.floating, 0.07);
  assert.equal(state.last.floatingCheaper, true);
  assert.equal(g.fake.sceneEvents.length, 0, 'no trigger on the first read');
});

test('triggers fire once per transition', async () => {
  resetState();
  const g = fakeGladys();
  await refreshPrices(g, config, { fetchImpl: makeFetch({ '07': '20' }), now: NOW });
  await refreshPrices(g, config, { fetchImpl: makeFetch({ '07': '400' }), now: NOW });
  await refreshPrices(g, config, { fetchImpl: makeFetch({ '07': '450' }), now: NOW });
  const keys = g.fake.sceneEvents.map((e) => e.key ?? e.trigger_key ?? e.event_key);
  const declared = manifest.scene_triggers.map((t) => t.key);
  assert.equal(g.fake.sceneEvents.length, 2, JSON.stringify(g.fake.sceneEvents));
  for (const key of keys) assert.ok(declared.includes(key), `${key} declared`);
  assert.ok(keys.includes('price_spike') && keys.includes('rolr_crossover'));
});

test('the poller skips reads inside the refresh interval', async () => {
  resetState();
  const g = fakeGladys();
  const poll = createPoller();
  const [device] = buildDiscoveredDevices(g, config);
  const opts = { fetchImpl: makeFetch({ '07': '50' }), now: NOW };
  assert.equal(await poll(g, device, config, opts), true);
  assert.equal(await poll(g, device, config, opts), false);
  assert.equal(await poll(g, { external_id: 'other' }, config, opts), false);
});

test('scene action refresh_prices returns its declared output', async () => {
  const declared = manifest.scene_actions.find((a) => a.key === 'refresh_prices');
  const original = globalThis.fetch;
  globalThis.fetch = makeFetch({ '07': '50' });
  try {
    resetState();
    const out = await SCENE_ACTIONS.refresh_prices(fakeGladys(), { config });
    assert.deepEqual(
      Object.keys(out),
      declared.outputs.map((o) => o.key),
    );
    assert.ok(out.hours >= 1);
  } finally {
    globalThis.fetch = original;
  }
});

test('the widget content is valid, with and without data', async () => {
  const g = fakeGladys();
  const widget = WIDGETS.price_status;
  resetState();
  assert.deepEqual(validateWidgetContent(await widget.get(g, { config })), []);
  await refreshPrices(g, config, { fetchImpl: makeFetch({ '07': '50', '08': '10' }), now: NOW });
  const content = await widget.get(g, { config, language: 'en' });
  assert.deepEqual(validateWidgetContent(content), []);
  const ids = new Set(
    g.fake
      ? buildDiscoveredDevices(g, config).flatMap((d) => d.features.map((f) => f.external_id))
      : [],
  );
  for (const c of content.components.filter((x) => x.device_feature))
    assert.ok(ids.has(c.device_feature));
  await assert.rejects(widget.action(g, { actionKey: 'nope', config }), /Unknown/);
});

test('snapshot is undefined when no hour covers now', () => {
  assert.equal(snapshot([], config, NOW), undefined);
});

test('delegated pricing: floating from the calendar, RoLR flat, no silent zero', async () => {
  const g = createFakeGladys({
    energyCalendars: {
      'spot-ab': [{ starts_at: '2026-12-17T07:00:00.000Z', value: 0.05 }],
    },
  });
  const floating = { template_key: 'ab-floating', inputs: { adder: 2 } };
  const [cost] = await priceIntervals(g, {
    contract: floating,
    intervals: [{ starts_at: '2026-12-17T07:00:00.000Z', kwh: 2, max_power_kw: 1 }],
  });
  assert.equal(cost.cost, 0.14);
  const [rolr] = await priceIntervals(g, {
    contract: { template_key: 'ab-rolr', inputs: { rate: 10 } },
    intervals: [{ starts_at: '2026-12-17T07:00:00.000Z', kwh: 3, max_power_kw: 1 }],
  });
  assert.ok(Math.abs(rolr.cost - 0.3) < 1e-9);
  await assert.rejects(
    priceIntervals(g, {
      contract: floating,
      intervals: [{ starts_at: '2026-12-17T09:00:00.000Z', kwh: 1, max_power_kw: 1 }],
    }),
    /No pool price/,
  );
  const current = await currentPrice(g, { contract: floating }, new Date('2026-12-17T07:10:00Z'));
  assert.equal(current.price, 0.07);
  assert.equal(current.next_price, null);
});
