// -----------------------------------------------------------------------------
// Device: ALBERTA ELECTRICITY PRICE. One virtual device (the AESO pool is one
// market for the whole province) with the current prices in CAD/kWh, refreshed
// by polling (see src/prices.js).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'alberta-price';
// Unique, stable id of the market: the AESO pool.
const PLATFORM_DEVICE_ID = 'aeso-pool';

export const FEATURE = {
  POOL: 'pool-price',
  FLOATING: 'floating-price',
  ROLR: 'rolr-price',
  CHEAPER: 'floating-cheaper',
};

export const poolPriceIds = (gladys) => gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);

const priceFeature = (ids, key, name) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
  type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
  unit: DEVICE_FEATURE_UNITS.DOLLAR,
  min: -1,
  max: 2,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

export const poolPrice = {
  key: DEVICE_TYPE,

  deviceExternalId: (gladys) => poolPriceIds(gladys).device,

  buildDevice(gladys) {
    const ids = poolPriceIds(gladys);
    return {
      name: 'Alberta electricity price (CAD/kWh)',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        priceFeature(ids, FEATURE.POOL, 'AESO pool price'),
        priceFeature(ids, FEATURE.FLOATING, 'Floating offer price'),
        priceFeature(ids, FEATURE.ROLR, 'RoLR price'),
        {
          name: 'Floating cheaper than RoLR',
          external_id: ids.feature(FEATURE.CHEAPER),
          category: DEVICE_FEATURE_CATEGORIES.SWITCH,
          type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
          min: 0,
          max: 1,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
      ],
    };
  },
};
