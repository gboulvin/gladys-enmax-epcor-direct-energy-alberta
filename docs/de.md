# ENMAX / EPCOR / Direct Energy (Alberta)

Variable Preise in Alberta auf Basis des AESO-Poolpreises plus RoLR-Tarif (ex-RRO): Preiskalender, Alarme und Widget für Kunden von ENMAX, EPCOR und Direct Energy.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **ENMAX** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Fordern Sie im [AESO-Entwicklerportal](https://developer-apim.aeso.ca) einen kostenlosen API-Schlüssel an und füllen Sie dann im Reiter **Konfiguration** aus:

- **AESO-API-Schlüssel** (als Geheimnis gespeichert, nie protokolliert);
- **Händlermarge (¢/kWh)**, die Ihr variables Angebot auf den Poolpreis aufschlägt;
- **RoLR-Tarif (¢/kWh)**, monatlich von Ihrem regulierten Anbieter festgelegt: bei Änderung aktualisieren (der Wert 10 ist nur ein Platzhalter);
- **Spitzenschwelle (¢/kWh)** und **Aktualisierungsintervall**.

Die Schaltfläche **AESO-Verbindung testen** prüft den Schlüssel.

## Verwendung

Die Integration erstellt ein Gerät, _Alberta electricity price (CAD/kWh)_, mit AESO-Poolpreis, Preis des variablen Angebots (Pool + Marge), RoLR-Preis und einem Binärwert _Floating cheaper than RoLR_. Sie speist außerdem den halbstündlichen Preiskalender `spot-ab` und bietet zwei Energievertragsvorlagen (variables Angebot, RoLR-Pauschale), mit denen Gladys Ihre Kosten berechnet.

## Szenen und Dashboards

- Auslöser: **Poolpreisspitze** (`price_spike`) und **Variabel vs. RoLR geändert** (`rolr_crossover`, Filter nach neuer Lage).
- Aktion: **Preise aktualisieren** (`refresh_prices`), Ausgabe `hours`.
- Widget: **Preis in Alberta**: variabler und RoLR-Preis, beste Option, nächste Stunde, günstigste Stunde, Aktualisierungsknopf.

## Grenzen

Preise in CAD/kWh, ohne GST, Netzentgelte und Fixkosten. AESO-Preise gelten stündlich; die laufende Stunde kann bis zur Abrechnung eine Prognose sein. Der Endpunkt der AESO-API wurde nach der öffentlichen Dokumentation geschrieben: Abweichungen bitte auf GitHub melden.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-enmax-epcor-direct-energy-alberta/issues).
