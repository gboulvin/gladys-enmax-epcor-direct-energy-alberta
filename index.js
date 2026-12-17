// -----------------------------------------------------------------------------
// Entry point of the ENMAX / EPCOR / Direct Energy (Alberta) integration.
// SDK wiring only: handlers are registered BEFORE connect(); the logic lives in
// src/ (prices.js, energy.js, scenes.js, widgets.js, devices/).
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { buildDiscoveredDevices, createPoller } from './src/devices/index.js';
import { currentPrice, priceIntervals } from './src/energy.js';
import { refreshPrices } from './src/prices.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

gladys.onScanRequest(async () => {
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
});

// Polling: Gladys polls once a minute, the poller applies the user's interval.
const pollDevice = createPoller();
gladys.onPoll(async (device) => {
  if (await pollDevice(gladys, device, config)) {
    refreshWidgets(gladys);
  }
});

// Manifest action: a button of the Configuration screen.
gladys.onAction('test_connection', async () => {
  const hours = await refreshPrices(gladys, config);
  return {
    en: `AESO connection OK: ${hours} hourly prices read.`,
    fr: `Connexion AESO OK : ${hours} prix horaires lus.`,
    de: `AESO-Verbindung OK: ${hours} Stundenpreise gelesen.`,
    es: `Conexión con AESO correcta: ${hours} precios por hora leídos.`,
  };
});

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, config }),
  );
}

// Delegated pricing of the energy contracts (see src/energy.js).
gladys.onEnergyPrice((request) => priceIntervals(gladys, request));
gladys.onEnergyCurrent((request) => currentPrice(gladys, request));

gladys.onConfigUpdated(async (newConfig) => {
  config = normalizeConfig(newConfig);
  try {
    await refreshPrices(gladys, config);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error('Refresh after a configuration change failed', err.message);
    await reportFailure();
  }
  refreshWidgets(gladys);
});

const reportFailure = () =>
  gladys
    .setConnectionStatus(false, {
      en: 'Cannot read the AESO prices: check the API key and the logs.',
      fr: "Impossible de lire les prix AESO : vérifiez la clé d'API et les logs.",
      de: 'AESO-Preise nicht lesbar: API-Schlüssel und Logs prüfen.',
      es: 'No se pueden leer los precios de AESO: revise la clave de API y los registros.',
    })
    .catch(() => {});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
    await refreshPrices(gladys, config);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    // Never log the key: only the message of the error.
    logger.error('Post-connection initialization failed', err.message);
    await reportFailure();
  }
  refreshWidgets(gladys);
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the ENMAX integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
