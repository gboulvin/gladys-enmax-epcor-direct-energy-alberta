# ENMAX / EPCOR / Direct Energy (Alberta)

Precios flotantes de Alberta indexados al precio del pool de AESO, más la tarifa RoLR (ex-RRO): calendario de precios, alertas y widget para clientes de ENMAX, EPCOR y Direct Energy.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **ENMAX** y pulse **Instalar**.
3. Espere a que arranque el contenedor.

## Configuración

Solicite una clave de API gratuita en el [portal de desarrolladores de AESO](https://developer-apim.aeso.ca) y, en la pestaña **Configuración**, rellene:

- **Clave de API de AESO** (guardada como secreto, nunca registrada);
- **Margen de la comercializadora (¢/kWh)** que su oferta flotante suma al precio del pool;
- **Tarifa RoLR (¢/kWh)**, fijada cada mes por su proveedor regulado: actualícela cuando cambie (el valor 10 es solo un ejemplo);
- **Umbral de pico (¢/kWh)** y **intervalo de actualización**.

El botón **Probar la conexión con AESO** comprueba la clave.

## Uso

La integración crea un dispositivo, _Alberta electricity price (CAD/kWh)_, con el precio del pool de AESO, el precio de la oferta flotante (pool + margen), el precio RoLR y un binario _Floating cheaper than RoLR_. También alimenta el calendario de precios `spot-ab` (por media hora) y ofrece dos plantillas de contrato de energía (oferta flotante, tarifa plana RoLR) que Gladys usa para calcular sus costes.

## Escenas y paneles

- Disparadores: **Pico del precio del pool** (`price_spike`) y **Flotante vs RoLR cambió** (`rolr_crossover`, filtro por la nueva situación).
- Acción: **Actualizar los precios** (`refresh_prices`), salida `hours`.
- Widget: **Precio en Alberta**: precios flotante y RoLR, mejor opción, próxima hora, hora más barata, botón de actualización.

## Límites

Los precios están en CAD/kWh, sin GST, entrega ni cargos fijos. Los precios de AESO son horarios; la hora en curso puede ser una previsión hasta que se liquide. El punto de acceso de la API de AESO se escribió según su documentación pública: comunique cualquier diferencia en GitHub.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-enmax-epcor-direct-energy-alberta/issues).
