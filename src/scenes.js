// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions`. The scene triggers
// (`price_spike`, `rolr_crossover`) are fired by src/prices.js.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshPrices } from './prices.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Re-read the AESO prices now. A failure fails this action only.
  async refresh_prices(gladys, { config }) {
    logger.info('Scene action refresh_prices');
    const hours = await refreshPrices(gladys, config);
    return { hours };
  },
};
