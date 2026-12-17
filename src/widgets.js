// -----------------------------------------------------------------------------
// Dashboard widget `price_status`: floating vs RoLR prices, the best option now
// and the cheapest upcoming hour, plus a refresh button.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { poolPriceIds, FEATURE } from './devices/poolPrice.js';
import { cheapestUpcoming, poolToKwh } from './pricing.js';
import { refreshPrices, state } from './prices.js';

const logger = createLogger({ name: 'widgets' });

export const PRICE_STATUS_WIDGET = 'price_status';
const ACTIONS = { REFRESH: 'refresh' };

const cents = (kwh) => `${(kwh * 100).toFixed(2)} ¢/kWh`;

export const WIDGETS = {
  [PRICE_STATUS_WIDGET]: {
    async get(gladys, { language = 'en', config }) {
      logger.debug('onWidgetGet <- price_status');
      const ids = poolPriceIds(gladys);
      const snap = state.last;
      const items = [];
      if (snap) {
        items.push({
          label: {
            en: 'Best option now',
            fr: 'Meilleure option',
            de: 'Beste Option',
            es: 'Mejor opción',
          },
          icon: 'check-circle',
          value: snap.floatingCheaper
            ? { en: 'Floating', fr: 'Flottant', de: 'Variabel', es: 'Flotante' }
            : { en: 'RoLR', fr: 'RoLR', de: 'RoLR', es: 'RoLR' },
          color: snap.floatingCheaper ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.INFO,
        });
        if (snap.next) {
          items.push({
            label: {
              en: 'Next hour (pool)',
              fr: 'Heure suivante (pool)',
              de: 'Nächste Stunde (Pool)',
              es: 'Próxima hora (pool)',
            },
            icon: 'clock',
            value: cents(snap.next.pool),
            color: WIDGET_COLORS.NEUTRAL,
          });
        }
        const best = cheapestUpcoming(state.hours);
        if (best) {
          const when = best.start.toLocaleTimeString(language, {
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'America/Edmonton',
          });
          items.push({
            label: {
              en: 'Cheapest upcoming hour',
              fr: 'Heure la moins chère',
              de: 'Günstigste Stunde',
              es: 'Hora más barata',
            },
            icon: 'trending-down',
            value: `${when} · ${cents(poolToKwh(best.price) + config.adder / 100)}`,
            color: WIDGET_COLORS.NEUTRAL,
          });
        }
      } else {
        items.push({
          label: { en: 'Prices', fr: 'Prix', de: 'Preise', es: 'Precios' },
          icon: 'alert-triangle',
          value: {
            en: 'Not read yet',
            fr: 'Pas encore lus',
            de: 'Noch nicht gelesen',
            es: 'Aún sin leer',
          },
          color: WIDGET_COLORS.WARNING,
        });
      }
      return {
        ttl_seconds: 300,
        components: [
          {
            type: 'value',
            label: {
              en: 'Floating offer',
              fr: 'Offre flottante',
              de: 'Variables Angebot',
              es: 'Oferta flotante',
            },
            icon: 'zap',
            device_feature: ids.feature(FEATURE.FLOATING),
          },
          {
            type: 'value',
            label: { en: 'RoLR rate', fr: 'Tarif RoLR', de: 'RoLR-Tarif', es: 'Tarifa RoLR' },
            icon: 'home',
            device_feature: ids.feature(FEATURE.ROLR),
          },
          { type: 'status', items },
          {
            type: 'button',
            label: {
              en: 'Refresh prices',
              fr: 'Actualiser les prix',
              de: 'Preise aktualisieren',
              es: 'Actualizar precios',
            },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- price_status.${actionKey}`);
      if (actionKey !== ACTIONS.REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      const hours = await refreshPrices(gladys, config);
      return {
        en: `${hours} hourly prices read.`,
        fr: `${hours} prix horaires lus.`,
        de: `${hours} Stundenpreise gelesen.`,
        es: `${hours} precios por hora leídos.`,
      };
    },
  },
};

/** Ask the core to re-pull every widget now (config change, reconnection). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
