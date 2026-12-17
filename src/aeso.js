// -----------------------------------------------------------------------------
// AESO (Alberta Electric System Operator) pool price client.
//
// The pool price is the hourly wholesale price, in $/MWh, that floating offers
// (ENMAX, EPCOR, Direct Energy...) and the RoLR are indexed on. The API needs a
// free key (https://developer-apim.aeso.ca), sent in the `X-API-Key` header.
// The key is never logged.
// -----------------------------------------------------------------------------

export const AESO_URL = 'https://apimgw.aeso.ca/public/poolprice-api/v1.1/price/poolPrice';

const pad = (n) => String(n).padStart(2, '0');
const isoDate = (date) =>
  `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;

/** Parse an AESO UTC timestamp ("2026-12-17 07:00") into a Date. */
export function parseAesoUtc(text) {
  const iso = String(text).trim().replace(' ', 'T');
  const date = new Date(iso.endsWith('Z') ? iso : `${iso}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Turn the raw "Pool Price Report" rows into hours `{ start, price, forecast }`
 * (price in $/MWh). An hour not settled yet has no `pool_price`: the forecast
 * stands in for it, flagged. An hour with neither is dropped.
 */
export function parsePoolPrices(body) {
  const rows = body?.return?.['Pool Price Report'];
  if (!Array.isArray(rows)) {
    throw new Error('Unexpected AESO response');
  }
  const hours = [];
  for (const row of rows) {
    const start = parseAesoUtc(row.begin_datetime_utc);
    const settled = row.pool_price === null || row.pool_price === '' ? NaN : Number(row.pool_price);
    const forecast =
      row.forecast_pool_price === null || row.forecast_pool_price === ''
        ? NaN
        : Number(row.forecast_pool_price);
    if (!start) continue;
    if (Number.isFinite(settled)) hours.push({ start, price: settled, forecast: false });
    else if (Number.isFinite(forecast)) hours.push({ start, price: forecast, forecast: true });
  }
  return hours.sort((a, b) => a.start - b.start);
}

/**
 * Fetch the pool prices from `daysBack` days ago to `daysAhead` days ahead.
 * @param {{ api_key: string }} config
 * @param {{ daysBack?: number, daysAhead?: number, fetchImpl?: typeof fetch, now?: Date }} [options]
 */
export async function fetchPoolPrices(config, options = {}) {
  const { daysBack = 1, daysAhead = 1, fetchImpl = fetch, now = new Date() } = options;
  if (!config.api_key) {
    throw new Error('AESO API key missing');
  }
  const day = 86_400_000;
  const url = new URL(AESO_URL);
  url.searchParams.set('startDate', isoDate(new Date(now.getTime() - daysBack * day)));
  url.searchParams.set('endDate', isoDate(new Date(now.getTime() + daysAhead * day)));
  const response = await fetchImpl(url, {
    headers: { 'X-API-Key': config.api_key, Accept: 'application/json' },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    throw new Error(`AESO API answered HTTP ${response.status}`);
  }
  return parsePoolPrices(await response.json());
}
