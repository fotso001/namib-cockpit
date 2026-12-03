# Namib Cockpit

Assistance numérique d'un explorateur en conditions extrêmes, projet de la Nuit de l'Info 2026 (sujet « Seul dans le Namib »).

**URL en ligne :** _à compléter après le déploiement_
**Équipe :** _à compléter_
**Défis choisis :** _à compléter_

Workflow Git (Git Flow, merge requests, conventions de commit) : voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Lancer le projet

```bash
npm install
npm run dev        # front (http://localhost:5173) + serveur (port 3001)
npm run tunnel     # URL HTTPS publique pour tester sur les téléphones
```

Les capteurs du téléphone (mouvement, GPS, vibration) exigent HTTPS hors `localhost` : sur téléphone, utilisez l'URL `https://….trycloudflare.com` affichée par `npm run tunnel`.

## Structure

```
shared/      code commun front + serveur
  types.ts      contrat de données (à modifier en premier)
  rules.ts      moteur de règles « aide à la décision » (seuils, alertes)
  simulator.ts  simulation des capteurs et robots (CH2019, QrX16, météo du camp)
server/      Express + Socket.IO : API REST, temps réel, sert le front en production
src/
  lib/live.ts   connexion temps réel + bascule en « mode autonome » si serveur injoignable
  lib/weather.ts météo réelle Open-Meteo
  store.ts      état global (Zustand)
  components/   Layout, AlertCenter (bannière + son + vibration)
  pages/        Cockpit, Missions, Sortie, Vigilance, QG
```

## Déploiement (un seul service)

Sur Render ou Railway, en « Web Service » Node :

- Build : `npm install && npm run build`
- Start : `npm start`

Le serveur sert le front compilé (`dist/`) et l'API sur le même port (`PORT` fourni par l'hébergeur).

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Développement (front + serveur, rechargement auto) |
| `npm run tunnel` | Tunnel HTTPS vers le front de dev |
| `npm run typecheck` | Vérification TypeScript |
| `npm run build` | Compilation du front |
| `npm start` | Serveur de production |
