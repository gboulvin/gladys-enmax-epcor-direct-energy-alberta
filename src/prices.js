// -----------------------------------------------------------------------------
// Price refresh: the one routine behind the device poll, the manifest action,
// the scene action and the widget button. It reads AESO, feeds the `spot-ab`
// tariff calendar, publishes the device states and fires the scene triggers on
// transitions. The last hours read are kept in memory for the widget.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { fetchPoolPrices } from './aeso.js';
import { snapshot, toCalendarEntries } from './pricing.js';
import { poolPriceIds, FEATURE } from './devices/poolPrice.js';

const logger = createLogger({ name: 'prices' });

export const SPOT_CALENDAR = 'spot-ab';
export const PRICE_SPIKE_TRIGGER = 'price_spike';
export const ROLR_CROSSOVER_TRIGGER = 'rolr_crossover';

export const state = { hours: [], last: undefined, spike: undefined, floatingCheaper: undefined };

/** Forget everything read so far (tests). */
export function resetState() {
  Object.assign(state, {
    hours: [],
    last: undefined,
    spike: undefined,
    floatingCheaper: undefined,
  });
}

/**
 * Read AESO and publish everything. Resolves the number of hours read.
 * @param {*} gladys
 * @param {*} config
 * @param {{ fetchImpl?: typeof fetch, now?: Date }} [options]
 */
export async function refreshPrices(gladys, config, options = {}) {
  const now = options.now ?? new Date();
  const hours = await fetchPoolPrices(config, { fetchImpl: options.fetchImpl, now });
  state.hours = hours;
  logger.info(`Read ${hours.length} hourly pool prices`);

  // Calendar: the 7-day-ahead bound is respected since AESO only forecasts a
  // few hours ahead; yesterday's settled prices fix late corrections.
  const entries = toCalendarEntries(hours);
  if (entries.length > 0) {
    await gladys.publishEnergyCalendar(SPOT_CALENDAR, entries);
  }

  const snap = snapshot(hours, config, now);
  state.last = snap;
  if (!snap) return hours.length;
  const ids = poolPriceIds(gladys);
  await gladys.publishStates([
    { device_feature_external_id: ids.feature(FEATURE.POOL), state: snap.pool },
    { device_feature_external_id: ids.feature(FEATURE.FLOATING), state: snap.floating },
    { device_feature_external_id: ids.feature(FEATURE.ROLR), state: snap.rolr },
    {
      device_feature_external_id: ids.feature(FEATURE.CHEAPER),
      state: snap.floatingCheaper ? 1 : 0,
    },
  ]);

  // One event per TRANSITION, none on the first read after a start.
  if (state.spike === false && snap.spike) {
    await gladys.publishSceneEvent(PRICE_SPIKE_TRIGGER, {
      device: ids.device,
      price: snap.pool,
      threshold: config.spike_threshold,
    });
  }
  if (state.floatingCheaper !== undefined && state.floatingCheaper !== snap.floatingCheaper) {
    await gladys.publishSceneEvent(ROLR_CROSSOVER_TRIGGER, {
      device: ids.device,
      direction: snap.floatingCheaper ? 'floating_cheaper' : 'rolr_cheaper',
      floating_price: snap.floating,
      rolr_price: snap.rolr,
    });
  }
  state.spike = snap.spike;
  state.floatingCheaper = snap.floatingCheaper;
  return hours.length;
}
