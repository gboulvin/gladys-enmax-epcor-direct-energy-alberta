// -----------------------------------------------------------------------------
// Device registry and poll dispatch. A single device today, kept as a list so a
// new device type is one file plus one line here.
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { poolPrice } from './poolPrice.js';
import { refreshPrices } from '../prices.js';

export const DEVICE_BLUEPRINTS = [poolPrice];

/** Discovery payload for Gladys (all devices). */
export const buildDiscoveredDevices = (gladys, config) =>
  DEVICE_BLUEPRINTS.map((bp) => bp.buildDevice(gladys, config));

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher. Gladys polls at most once a minute; the
 * user's `poll_frequency` (seconds) is applied by skipping the polls in
 * between. Resolves `true` when AESO was read, `false` when skipped. A read
 * that throws is retried at the next poll.
 */
export function createPoller() {
  let lastRead;
  return async function pollDevice(gladys, device, config, options) {
    if (!DEVICE_BLUEPRINTS.some((bp) => bp.deviceExternalId(gladys) === device.external_id)) {
      return false;
    }
    const now = Date.now();
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await refreshPrices(gladys, config, options);
    lastRead = now;
    return true;
  };
}
