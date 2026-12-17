// -----------------------------------------------------------------------------
// Pure price maths. Prices are in CAD per kWh unless a name says otherwise.
// AESO publishes $/MWh; configuration values are in cents/kWh.
// GST and delivery (distribution/transmission) charges are NOT included.
// -----------------------------------------------------------------------------

export const SLOT_MS = 30 * 60_000;
export const HOUR_MS = 60 * 60_000;

const round = (value) => Math.round(value * 1e6) / 1e6;

/** Pool price in $/MWh -> CAD/kWh. */
export const poolToKwh = (poolMwh) => round(poolMwh / 1000);

/** Floating offer: pool price plus the retailer margin (cents/kWh). */
export const floatingPrice = (poolKwh, adderCents) => round(poolKwh + adderCents / 100);

/** RoLR (ex-RRO) flat rate, cents/kWh -> CAD/kWh. */
export const rolrPrice = (rateCents) => round(rateCents / 100);

/**
 * Half-hour calendar entries of the `spot-ab` calendar: the pool price is
 * hourly, so each hour covers two slots. Prices are the raw pool price: the
 * contract templates add the margin.
 */
export function toCalendarEntries(hours) {
  return hours.flatMap(({ start, price }) =>
    [0, SLOT_MS].map((offset) => ({
      starts_at: new Date(start.getTime() + offset).toISOString(),
      price: poolToKwh(price),
    })),
  );
}

/** The hour covering `now`, and the next one, among the fetched hours. */
export function currentAndNext(hours, now = new Date()) {
  const t = now.getTime();
  const current = hours.find((h) => h.start.getTime() <= t && t < h.start.getTime() + HOUR_MS);
  const next = hours.find((h) => h.start.getTime() === (current?.start.getTime() ?? t) + HOUR_MS);
  return { current, next };
}

/** Cheapest upcoming hour (starting now or later, hour in progress included). */
export function cheapestUpcoming(hours, now = new Date()) {
  const t = now.getTime();
  const upcoming = hours.filter((h) => h.start.getTime() + HOUR_MS > t);
  return upcoming.reduce((best, h) => (!best || h.price < best.price ? h : best), undefined);
}

/** Snapshot of the prices of the current hour for the device and the widget. */
export function snapshot(hours, config, now = new Date()) {
  const { current, next } = currentAndNext(hours, now);
  if (!current) return undefined;
  const pool = poolToKwh(current.price);
  const floating = floatingPrice(pool, config.adder);
  const rolr = rolrPrice(config.rolr_rate);
  return {
    pool,
    floating,
    rolr,
    floatingCheaper: floating < rolr,
    spike: pool * 100 > config.spike_threshold,
    next: next ? { start: next.start, pool: poolToKwh(next.price) } : undefined,
    forecast: current.forecast,
  };
}
