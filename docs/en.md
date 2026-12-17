# ENMAX / EPCOR / Direct Energy (Alberta)

Alberta floating-rate prices indexed on the AESO pool price, plus the RoLR (ex-RRO) rate: price calendar, alerts and a dashboard widget for ENMAX, EPCOR and Direct Energy customers.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **ENMAX** and click **Install**.
3. Wait for the container to start.

## Configuration

Request a free API key on the [AESO developer portal](https://developer-apim.aeso.ca), then in the **Configuration** tab fill in:

- **AESO API key** (stored as a secret, never logged);
- **Retailer margin (¢/kWh)** added to the pool price by your floating offer;
- **RoLR rate (¢/kWh)**, set monthly by your regulated provider: update it when it changes (the default of 10 is only a placeholder);
- **Spike threshold (¢/kWh)** and the **refresh interval**.

The **Test the AESO connection** button checks the key.

## Usage

The integration creates one device, _Alberta electricity price (CAD/kWh)_, with the AESO pool price, the floating offer price (pool + margin), the RoLR price and a binary _Floating cheaper than RoLR_. It also feeds the half-hourly `spot-ab` price calendar and offers two energy contract templates (floating offer, RoLR flat rate) that Gladys uses to compute your costs.

## Scenes and dashboards

- Triggers: **Pool price spike** (`price_spike`) and **Floating vs RoLR changed** (`rolr_crossover`, filter on the new situation).
- Action: **Refresh the prices** (`refresh_prices`), output `hours`.
- Widget: **Alberta price**: floating and RoLR prices, best option now, next hour, cheapest upcoming hour, refresh button.

## Limits

Prices are in CAD/kWh, without GST, delivery or fixed charges. AESO prices are hourly; the current hour can be a forecast until it settles. The AESO API endpoint was written from its public documentation: report any difference on GitHub.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-enmax-epcor-direct-energy-alberta/issues).
