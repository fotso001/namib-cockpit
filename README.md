# Namib Cockpit

Projet de la Nuit de l'Info 2026, sujet « l'assistance numérique d'un explorateur en conditions extrêmes ».
Un explorateur passe 121 jours seul dans le désert du Namib, avec deux robots : QrX16, une mule 4x4, et CH2019, qui patrouille autour du camp.
Namib Cockpit est l'application web qu'il garde sur son téléphone, même épuisé et en plein soleil : gros boutons, fort contraste, peu de texte, codes couleur vert, orange et rouge.
Elle lui montre l'état du camp et des robots, le prévient des dangers, l'aide à préparer ses sorties et à suivre ses protocoles, et surveille sa vigilance.
Un QG distant suit tout en temps réel et est alerté si l'explorateur ne répond plus.

- **Application en ligne :** https://namib-cockpit-production.up.railway.app
- **Dépôt :** https://gitlab.esiea.fr/ephraimboris.fotsongougiegne/namib_cockpit
- **Équipe :** Bridget, Christy, Oumar, Ephraim, Durel 
- **Défis relevés :** l'assistance numérique d'un explorateur en conditions extrêmes

## Fonctionnalités

### 1. Cockpit numérique portable

- **Capteurs du camp en temps réel** : température de l'air et du sol, température ressentie (indice de chaleur NOAA), humidité, vent. Une journée simulée dure 4 minutes, pour montrer le cycle jour/nuit en démo.
- **Météo réelle du Namib** via Open-Meteo : conditions actuelles (température, humidité, vent, indice UV, minimales et maximales du jour), frise des 48 prochaines heures (température, précipitations, heures d'orage), détail heure par heure et résumé sur 3 jours.
- **Alerte d'orage** : un orage prévu dans les 3 prochaines heures déclenche une alerte rouge, des rafales annoncées au-delà de 60 km/h une alerte orange. Un menu de démo permet d'injecter une prévision d'orage.
- **Carte** OpenStreetMap du camp (Sossusvlei) : camp, hélisurface de secours, position de l'explorateur (GPS réel près du camp, sinon simulée), robots, et trajet en pointillés de QrX16 pendant un rapatriement.
- **Commande des robots** : QrX16 (suivre l'explorateur, attendre sur place, retour au camp, rapatriement vers l'hélisurface avec confirmation et QG prévenu) et CH2019 (patrouille, pause). Les commandes sont relayées en temps réel à tous les écrans ouverts.
- **Centre d'alertes** : bannière plein écran, vibration et bip sonore, bouton « J'ai compris ». Les alertes viennent d'un moteur de règles : chaleur élevée, risque de coup de chaleur, vent fort, batterie faible d'un robot, serpent détecté par CH2019, orage et rafales prévus.
- **Mode autonome** : si le serveur est injoignable (lien satellite coupé), le simulateur tourne dans le navigateur et l'application continue de fonctionner.
- **Application installable (PWA)** : s'installe sur l'écran d'accueil du téléphone et s'ouvre sans réseau ; les tuiles de carte déjà vues et la dernière météo restent disponibles. Indicateur « Hors ligne », bandeau « Nouvelle version disponible ».
- **Accessibilité** : réglage « Grand texte » mémorisé, lien d'évitement « Aller au contenu », contrastes renforcés, grosses cibles tactiles. Audit détaillé dans [docs/accessibilite.md](docs/accessibilite.md).

### 2. Check-list, planification et suivi

- **Préparation de sortie** : choix de la durée, de la difficulté et du moyen (à pied ou avec QrX16). Le paquetage est calculé automatiquement : eau selon la difficulté (+1 jour de réserve), vivres, communication, sécurité, santé, matériel, bivouac. Le poids total est affiché.
- **Départ bloqué** tant qu'un objet manque dans le sac ou qu'un appareil n'est pas assez chargé (radio, téléphone satellite, balise, GPS, lampe), ou que la batterie de QrX16 est insuffisante. Conseils si la charge à pied dépasse 25 kg ou si la chaleur est trop forte. À la validation, le QG est prévenu.
- **Missions** : 10 protocoles médicaux et techniques (bilans de santé du matin et du soir, panneaux solaires, éolienne, QrX16, CH2019, réserves d'eau, périmètre du camp, sauvegarde des données, journal de bord), chacun avec sa fréquence, son créneau et ses étapes. Vue « Aujourd'hui » triée (en retard, à faire, faites), taux de conformité sur 7 jours, saisie des mesures avec plages normales (une valeur hors plage s'affiche en rouge et alerte le QG), rapport envoyé au QG à chaque protocole terminé, alerte unique quand une tâche passe en retard.

### 3. Télé-assistance vie

- **Test de réflexes** : 5 essais, la médiane est comparée à une référence ; un score de vigilance sur 100 est calculé et envoyé au QG. Score sous 50 : alerte « Vigilance en baisse ».
- **Surveillance automatique** par les capteurs du téléphone : pas, mouvement, détection de chute, immobilité prolongée (2 minutes), rapport automatique au QG chaque minute.
- **Contrôle « Tout va bien ? »** en plein écran, périodique (2 à 30 minutes), après une chute ou une immobilité. Sans réponse dans le délai, une alerte urgente part au QG.
- **Vue QG** : statut de l'explorateur (tout va bien, à surveiller, urgence), dernier signe de vie, vigilance, temps de réaction et son évolution, pas, rapports reçus, historique des alertes.

## Architecture

```mermaid
flowchart LR
  subgraph Navigateur["Téléphone de l'explorateur / écran du QG"]
    UI["Front React (PWA)<br/>Cockpit · Missions · Sortie · Vigilance · QG"]
    SW["Service worker<br/>cache de l'app, des tuiles et de la météo"]
    LocalSim["Simulateur local<br/>(mode autonome)"]
  end
  subgraph Serveur["Serveur Node (Railway)"]
    API["Express + Socket.IO<br/>API REST, temps réel, sert le front"]
    Sim["Simulateur<br/>capteurs du camp, QrX16, CH2019"]
    Rules["Moteur de règles<br/>chaleur, vent, batteries, serpent"]
  end
  Meteo["Open-Meteo<br/>météo réelle et prévisions 48 h"]
  Forecast["Règles de prévision<br/>orage, rafales"]

  Sim --> Rules
  Sim -- télémétrie --> API
  Rules -- alertes --> API
  API <-- "Socket.IO : télémétrie, alertes, rapports, commandes des robots" --> UI
  UI -- "serveur injoignable" --> LocalSim
  LocalSim --> Rules
  UI --> SW
  SW -- HTTPS --> Meteo
  Meteo --> Forecast
  Forecast -- alertes --> UI
```

Le code partagé entre le front et le serveur est dans `shared/` : le simulateur et le moteur de règles tournent donc à l'identique côté serveur et, en mode autonome, dans le navigateur.

## Lancer le projet en local

Prérequis : Node 24.

```bash
npm install
npm run dev        # front (http://localhost:5173) + serveur (port 3001)
npm run tunnel     # URL HTTPS publique pour tester sur les téléphones
```

Les capteurs du téléphone (mouvement, vibration) exigent HTTPS hors `localhost` : sur téléphone, utilisez l'URL `https://….trycloudflare.com` affichée par `npm run tunnel`, ou l'application en ligne.

Pour voir le temps réel, ouvrez deux onglets : l'un sur `/vigilance` (explorateur), l'autre sur `/qg`.

## Structure

```
shared/        code commun front + serveur
  types.ts       contrat de données
  rules.ts       moteur de règles (seuils, alertes)
  simulator.ts   simulation des capteurs et robots (CH2019, QrX16, météo du camp)
  kit.ts         paquetage et règles de préparation de sortie
  missions.ts    protocoles de mission, échéances, conformité
server/        Express + Socket.IO : API REST, temps réel, sert le front en production
src/
  lib/           temps réel et mode autonome (live.ts), météo, sortie, missions, vigilance, capteurs
  store.ts       état global (Zustand)
  components/    Layout, AlertCenter, CheckInGuard, ReactionTest, ForecastStrip, RobotControl, Segmented
  pages/         Cockpit, Missions, Sortie, Vigilance, QG
public/        icônes de l'application installable
docs/          script de démo, plan de test, audit d'accessibilité
```

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Développement (front + serveur, rechargement auto) |
| `npm run tunnel` | Tunnel HTTPS vers le front de dev |
| `npm run typecheck` | Vérification TypeScript |
| `npm run build` | Compilation du front |
| `npm start` | Serveur de production |

## Déploiement

Un seul service Node sur Railway : le serveur sert le front compilé (`dist/`) et l'API sur le même port (`PORT` fourni par l'hébergeur).

- Build : `npm ci --include=dev --ignore-scripts && npm run build` (voir `railway.json`)
- Start : `npm start`
- Santé : `GET /api/health`

Seule la branche `main` est déployée, après chaque release. Le pipeline GitLab vérifie les types et le build, puis un job `smoke` démarre le serveur de production et vérifie `/api/health`.

## Organisation

Git Flow allégé (branches `feature/*`, merge requests vers `develop`, releases vers `main`), commits Conventional Commits : voir [CONTRIBUTING.md](CONTRIBUTING.md).

- [Script de démo (3 minutes)](docs/demo.md)
- [Plan de test](docs/tests.md)
- [Audit d'accessibilité](docs/accessibilite.md)
