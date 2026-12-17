# ENMAX / EPCOR / Direct Energy (Alberta)

Prix flottants albertains indexés sur le prix du pool AESO, plus le tarif RoLR (ex-RRO) : calendrier de prix, alertes et widget pour les clients d'ENMAX, EPCOR et Direct Energy.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **ENMAX** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur.

## Configuration

Demandez une clé d'API gratuite sur le [portail développeur AESO](https://developer-apim.aeso.ca), puis, dans l'onglet **Configuration**, renseignez :

- **Clé d'API AESO** (stockée comme un secret, jamais journalisée) ;
- **Marge du fournisseur (¢/kWh)** ajoutée au prix du pool par votre offre flottante ;
- **Tarif RoLR (¢/kWh)**, fixé chaque mois par votre fournisseur réglementé : mettez-le à jour quand il change (la valeur 10 n'est qu'un exemple) ;
- **Seuil de pic (¢/kWh)** et **intervalle de rafraîchissement**.

Le bouton **Tester la connexion AESO** vérifie la clé.

## Utilisation

L'intégration crée un appareil, _Alberta electricity price (CAD/kWh)_, avec le prix du pool AESO, le prix de l'offre flottante (pool + marge), le prix RoLR et un binaire _Floating cheaper than RoLR_. Elle alimente aussi le calendrier de prix `spot-ab` (par demi-heure) et propose deux modèles de contrat d'énergie (offre flottante, tarif RoLR fixe) que Gladys utilise pour calculer vos coûts.

## Scènes et tableaux de bord

- Déclencheurs : **Pic du prix du pool** (`price_spike`) et **Flottant vs RoLR changé** (`rolr_crossover`, filtre sur la nouvelle situation).
- Action : **Actualiser les prix** (`refresh_prices`), sortie `hours`.
- Widget : **Prix en Alberta** : prix flottant et RoLR, meilleure option, heure suivante, heure la moins chère, bouton d'actualisation.

## Limites

Les prix sont en CAD/kWh, hors TPS, livraison et frais fixes. Les prix AESO sont horaires ; l'heure en cours peut être une prévision avant son règlement. Le point d'accès de l'API AESO a été écrit d'après sa documentation publique : signalez tout écart sur GitHub.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-enmax-epcor-direct-energy-alberta/issues).
