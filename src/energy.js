// -----------------------------------------------------------------------------
// Energy contracts (delegated pricing): the templates declared in the manifest
// `energy_contracts` are priced here from the `spot-ab` calendar.
//   - ab-floating: pool price + the retailer margin (input `adder`, cents/kWh)
//   - ab-rolr:     flat RoLR rate (input `rate`, cents/kWh)
// Pricing must be deterministic and never silently zero: a missing price
// throws, the core retries later.
// -----------------------------------------------------------------------------

import { SPOT_CALENDAR } from './prices.js';
import { SLOT_MS, floatingPrice, rolrPrice } from './pricing.js';

export const TEMPLATE = { FLOATING: 'ab-floating', ROLR: 'ab-rolr' };

const inputNumber = (contract, key, fallback) => {
  const value = Number(contract.inputs?.[key]);
  return Number.isFinite(value) ? value : fallback;
};

/** Price per kWh of a contract for a given spot price (CAD/kWh). */
export function unitPrice(contract, spot) {
  if (contract.template_key === TEMPLATE.ROLR) {
    return rolrPrice(inputNumber(contract, 'rate', 0));
  }
  if (contract.template_key === TEMPLATE.FLOATING) {
    if (spot === undefined) throw new Error('No pool price published for this slot');
    return floatingPrice(spot, inputNumber(contract, 'adder', 0));
  }
  throw new Error(`Unknown contract template ${contract.template_key}`);
}

const labelOf = (contract) => (contract.template_key === TEMPLATE.ROLR ? 'RoLR' : 'Pool + margin');

async function spotBySlot(gladys, from, to) {
  const entries = await gladys.getEnergyCalendar(SPOT_CALENDAR, { from, to });
  return new Map(entries.map((e) => [new Date(e.starts_at).getTime(), Number(e.value)]));
}

export async function priceIntervals(gladys, { contract, intervals }) {
  if (intervals.length === 0) return [];
  const times = intervals.map((i) => new Date(i.starts_at).getTime());
  const spot =
    contract.template_key === TEMPLATE.ROLR
      ? new Map()
      : await spotBySlot(gladys, new Date(Math.min(...times)), new Date(Math.max(...times)));
  return intervals.map((interval, index) => ({
    starts_at: interval.starts_at,
    cost: Math.max(0, interval.kwh * unitPrice(contract, spot.get(times[index]))),
    label: labelOf(contract),
  }));
}

export async function currentPrice(gladys, { contract }, now = new Date()) {
  const slot = Math.floor(now.getTime() / SLOT_MS) * SLOT_MS;
  const spot =
    contract.template_key === TEMPLATE.ROLR
      ? new Map()
      : await spotBySlot(gladys, new Date(slot), new Date(slot + SLOT_MS));
  const price = (at) => {
    const value = spot.get(at);
    return contract.template_key === TEMPLATE.ROLR || value !== undefined
      ? unitPrice(contract, value)
      : null;
  };
  return {
    price: price(slot),
    valid_until: new Date(slot + SLOT_MS),
    next_price: price(slot + SLOT_MS),
    label: labelOf(contract),
  };
}
