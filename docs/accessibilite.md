# Accessibilité et ergonomie — Namib Cockpit

Audit mené sur l'application complète (les 5 écrans), avec pour référence les
**WCAG 2.1 niveau AA**. Le public visé est un explorateur épuisé, en plein soleil,
souvent avec des gants et une seule main disponible. Les priorités sont donc :
gros contrastes, grosses cibles, peu de texte, et aucune information portée par
la couleur seule.

## Méthode

- Relecture du code de tous les écrans (`src/pages/`, `src/components/`) et de la
  feuille de style globale (`src/index.css`).
- Vérification des contrastes avec les seuils WCAG (4,5:1 pour le texte,
  3:1 pour les éléments d'interface et le texte de grande taille).
- Navigation clavier complète : tabulation, activation, focus visible.
- Test des cibles tactiles à partir de la taille des classes Tailwind
  (`min-h-11` = 44 px, `min-h-12` = 48 px).
- Contrôle des libellés d'accessibilité, des rôles ARIA et de l'ordre des titres.
- `npm run typecheck` et `npm run build` après chaque série de corrections.

## Corrections apportées

### Contrastes

| Problème constaté | Correction | Fichiers |
|---|---|---|
| Textes `text-stone-500` sur fond blanc ou sable, à la limite de 4,5:1 | Passés en `text-stone-600` (≈ 7:1 sur blanc) dans toute l'interface | `src/pages/*.tsx`, `src/components/ModulePlaceholder.tsx` |
| Badges de connexion (`bg-green-100 text-ok`, `bg-orange-100 text-warn`) sous 4,5:1 | Fonds pleins `bg-ok` / `bg-warn` avec texte blanc | `src/components/Layout.tsx` |
| Badges d'état de l'explorateur au QG sous 4,5:1 | Fonds pleins vert / orange / rouge, texte blanc | `src/pages/QG.tsx` |
| Badges de batterie (`bg-green-100 text-ok`) trop faibles | Fonds pleins `bg-ok` / `bg-danger`, texte blanc | `src/pages/Sortie.tsx` |
| Case à cocher non cochée avec bordure `stone-400` (≈ 2,4:1) | Bordure `stone-600` | `src/pages/Sortie.tsx` |

Les codes couleur vert / orange / rouge restent systématiquement doublés d'un
texte ou d'un pictogramme (« ✓ », « ⚠ », « 🚨 », libellé d'état) : l'information
ne dépend pas uniquement de la couleur.

### Cibles tactiles (44 × 44 px minimum)

| Élément | Correction | Fichier |
|---|---|---|
| Boutons standards | `min-h-12` (48 px) déjà présent dans `.btn` | `src/index.css` |
| Boutons des robots | `min-h-14` (56 px) | `src/components/RobotControl.tsx` |
| Boutons « − » / « + » de la durée de sortie | `min-h-12` conservé + libellés accessibles | `src/pages/Sortie.tsx` |
| Bouton « Recharger » d'un appareil | Passé de 40 px à `min-h-11` (44 px) | `src/pages/Sortie.tsx` |
| Lien « Réinitialiser » (référence de réflexes) | Zone cliquable portée à `min-h-11` avec marge | `src/pages/Vigilance.tsx` |
| Résumés repliables « Démo » | `min-h-11` et alignement vertical | `src/pages/Vigilance.tsx`, `src/components/ForecastStrip.tsx` |
| Navigation principale | `min-h-16` (64 px) | `src/components/Layout.tsx` |

### Focus clavier

- Ajout d'un **anneau de focus global** bleu de 3 px, visible sur fond clair
  comme sur fond sombre (`src/index.css`).
- Ajout d'un **lien d'évitement « Aller au contenu »**, visible uniquement au
  focus clavier, et cible `main#contenu` focusable (`src/components/Layout.tsx`).
- Les boutons, liens, résumés et champs conservent tous un focus visible, y
  compris sur les bannières d'alerte.

### Libellés et messages dynamiques

| Élément | Correction | Fichier |
|---|---|---|
| Boutons icône seule « − » / « + » | `aria-label` explicites | `src/pages/Sortie.tsx` |
| Bannière d'alerte | `role="alert"` + `aria-live="assertive"` + `aria-atomic` | `src/components/AlertCenter.tsx` |
| Compte à rebours du contrôle de vigilance | `aria-live` poli, puis `assertive` à l'escalade, relié par `aria-describedby` | `src/components/CheckInGuard.tsx` |
| Message d'urgence au QG | `role="alert"` + `aria-live="assertive"` | `src/pages/QG.tsx` |
| Navigation principale | `aria-label="Navigation principale"` | `src/components/Layout.tsx` |
| Boutons de commande des robots | `aria-pressed` uniquement pour les commandes qui décrivent un état (suivre, attendre, patrouiller, pause) | `src/components/RobotControl.tsx` |
| Confirmation de rapatriement | `role="alertdialog"` + `aria-labelledby`, confirmation dans la page (pas de `confirm()`) | `src/components/RobotControl.tsx` |

### Structure, titres et langue

- `lang="fr"` déjà présent sur `<html>` (`index.html`).
- Un seul `<h1>` (en-tête de l'application), puis `<h2>` par section et `<h3>`
  pour les sous-blocs (prévisions, robots, graphiques) : pas de saut de niveau.
- Les graphiques SVG (frise météo, courbe de réaction) exposent un
  `role="img"` et un `aria-label` ; les données chiffrées restent disponibles
  sous forme de texte (cartes, listes horaires).

### Mouvement

- Ajout de `@media (prefers-reduced-motion: reduce)` qui neutralise animations,
  transitions et défilement animé (`src/index.css`).

### Modale de contrôle de vigilance (`CheckInGuard`)

- À l'ouverture, le focus est placé automatiquement sur **« Je vais bien »**.
- Le focus clavier est **piégé** dans la modale (la touche Tab y reste).
- Le focus est **restitué** à l'élément précédent après la réponse.
- `role="alertdialog"`, `aria-modal="true"`, titre et statut reliés par
  `aria-labelledby` / `aria-describedby`.

## Ce qui reste à améliorer

- **Test avec un lecteur d'écran réel** (NVDA sur Windows, VoiceOver sur iPhone) :
  les rôles et libellés sont en place, mais seule une session manuelle confirme
  le confort d'écoute.
- **Carte Leaflet** : les marqueurs ne sont pas tous atteignables au clavier.
  Une liste textuelle des robots et de leurs positions pourrait compléter la
  carte dans une version ultérieure.
- **Zoom à 200 %** : à vérifier sur petit téléphone, notamment la barre de
  navigation fixe et la barre de validation de sortie.
- **États désactivés** : le contraste des boutons désactivés est volontairement
  atténué (exempté par WCAG), à ne pas confondre avec un bouton actif.
- **Bandeau « Nouvelle version disponible » et réglage « Grand texte »** (module
  PWA) : à contrôler une fois ce module fusionné dans `develop`
  (`aria-live`, taille de la cible, mémorisation).
- **Daltonisme** : les codes sont doublés par du texte, mais un test avec un
  simulateur de vision des couleurs reste souhaitable.
- **Tests sur téléphone avec gants** : les cibles font au moins 44 px, mais seule
  une manipulation réelle valide le confort d'usage.

## Vérifications finales

- `npm run typecheck` : OK
- `npm run build` : OK
- Parcours clavier des 5 écrans : navigation, activation des boutons,
  ouverture/fermeture des blocs « Démo », confirmation de rapatriement.
- Aucune régression visuelle constatée sur les écrans Cockpit, Missions, Sortie,
  Vigilance et QG.
