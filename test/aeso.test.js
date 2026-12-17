import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchPoolPrices, parsePoolPrices } from '../src/aeso.js';

const body = {
  return: {
    'Pool Price Report': [
      { begin_datetime_utc: '2026-12-17 08:00', pool_price: null, forecast_pool_price: '40.5' },
      { begin_datetime_utc: '2026-12-17 07:00', pool_price: '25.1', forecast_pool_price: '20' },
      { begin_datetime_utc: '2026-12-17 09:00', pool_price: null, forecast_pool_price: null },
    ],
  },
};

test('parsePoolPrices sorts, prefers the settled price and drops empty hours', () => {
  const hours = parsePoolPrices(body);
  assert.equal(hours.length, 2);
  assert.equal(hours[0].start.toISOString(), '2026-12-17T07:00:00.000Z');
  assert.deepEqual([hours[0].price, hours[0].forecast], [25.1, false]);
  assert.deepEqual([hours[1].price, hours[1].forecast], [40.5, true]);
});

test('parsePoolPrices refuses an unexpected body', () => {
  assert.throws(() => parsePoolPrices({}), /Unexpected/);
});

test('fetchPoolPrices sends the key in a header, never in the URL', async () => {
  let seen;
  const fetchImpl = async (url, init) => {
    seen = { url: String(url), headers: init.headers };
    return { ok: true, json: async () => body };
  };
  const hours = await fetchPoolPrices(
    { api_key: 'secret-key' },
    { fetchImpl, now: new Date('2026-12-17T12:00:00Z') },
  );
  assert.equal(hours.length, 2);
  assert.equal(seen.headers['X-API-Key'], 'secret-key');
  assert.ok(!seen.url.includes('secret-key'));
  assert.match(seen.url, /startDate=2026-12-16&endDate=2026-12-18/);
});

test('fetchPoolPrices fails without a key and on an HTTP error', async () => {
  await assert.rejects(fetchPoolPrices({ api_key: '' }), /key missing/);
  const fetchImpl = async () => ({ ok: false, status: 403 });
  await assert.rejects(fetchPoolPrices({ api_key: 'k' }, { fetchImpl }), /HTTP 403/);
});
