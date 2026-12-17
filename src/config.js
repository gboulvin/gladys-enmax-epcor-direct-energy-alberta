// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest `default`s.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  // AESO API key (secret, no default).
  api_key: '',
  // Retailer margin added to the pool price of a floating offer, in cents/kWh.
  adder: 0,
  // RoLR (ex-RRO) rate of the user's distribution area, in cents/kWh. It is
  // set monthly by the regulated provider: the user keeps it up to date.
  rolr_rate: 10,
  // Pool price (cents/kWh) above which the `price_spike` trigger fires.
  spike_threshold: 30,
  // Seconds between two reads of the AESO API (Gladys polls once a minute at
  // most: slower intervals are applied by skipping polls).
  poll_frequency: 900,
  // Reserved key, not in config_schema: only the cloud is used, so Gladys shows
  // no "prefer local" toggle, but the key is harmless if it ever arrives.
  GLADYS_PREFER_LOCAL: true,
};

const number = (value, fallback) => {
  const parsed = Number(value ?? fallback);
  return Number.isFinite(parsed) ? parsed : fallback;
};

/**
 * Merge the user config with the defaults and force the types (a form can
 * send numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    api_key: String(raw.api_key ?? '').trim(),
    adder: number(raw.adder, DEFAULT_CONFIG.adder),
    rolr_rate: number(raw.rolr_rate, DEFAULT_CONFIG.rolr_rate),
    spike_threshold: number(raw.spike_threshold, DEFAULT_CONFIG.spike_threshold),
    poll_frequency: number(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency),
    GLADYS_PREFER_LOCAL: raw.GLADYS_PREFER_LOCAL !== false,
  };
}
