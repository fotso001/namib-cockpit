# Plan de test manuel

À dérouler sur l'application en ligne (https://namib-cockpit-production.up.railway.app), sur PC **et** sur téléphone.
Cocher la colonne quand le résultat attendu est obtenu ; noter tout écart et prévenir la personne concernée.

Avant de commencer : vider les données du site (ou utiliser une fenêtre de navigation privée) pour partir d'un état neuf.

## Général

| Test | Résultat attendu | PC | Téléphone |
|---|---|---|---|
| Ouvrir l'URL | Redirection vers `/cockpit`, en-tête « Namib Cockpit » | [ ] | [ ] |
| Badge de connexion | « ● Liaison QG » (fond vert) après quelques secondes | [ ] | [ ] |
| « Grand texte » | Toute l'interface s'agrandit ; le réglage reste actif après rechargement | [ ] | [ ] |
| Touche Tab au chargement | Lien « Aller au contenu » visible, il place le focus sur le contenu | [ ] | — |
| Barre de navigation | 5 onglets : Cockpit, Missions, Sortie, Vigilance, QG ; l'onglet actif est sur fond noir | [ ] | [ ] |
| Recharger une page directement (ex. `/qg`) | La page s'affiche, pas d'erreur 404 | [ ] | [ ] |
| Lisibilité en extérieur | Textes et boutons lisibles, aucun bouton trop petit pour le pouce | — | [ ] |
| `/api/health` | Réponse `{"ok":true,…}` | [ ] | — |

## Cockpit

| Test | Résultat attendu | PC | Téléphone |
|---|---|---|---|
| Capteurs du camp | Air, sol, ressentie, humidité, vent affichés et mis à jour toutes les 2 s | [ ] | [ ] |
| Météo réelle | Ligne « Météo réelle : désert du Namib » avec température, humidité, vent, UV, min/max | [ ] | [ ] |
| Prévisions | Frise « Prochaines 48 heures » (courbe rouge, barres bleues), détail des 24 prochaines heures défilable, résumé sur 3 jours | [ ] | [ ] |
| Démo > « Injecter une prévision d'orage » | Bannières « Rafales annoncées » (orange) et « Orage prévu » (rouge) ; points rouges sur la frise | [ ] | [ ] |
| « Revenir aux prévisions réelles » | Frise réelle réaffichée, bouton grisé | [ ] | [ ] |
| Carte | Points « Camp », « Hélisurface », « Explorateur (simulé) » et les deux robots ; CH2019 se déplace autour du camp | [ ] | [ ] |
| Robots | Cartes QrX16 et CH2019 avec rôle, état et batterie (rouge si ≤ 20 %) | [ ] | [ ] |
| CH2019 « Pause de la patrouille » puis « Patrouiller » | CH2019 s'arrête puis repart ; état « À l'arrêt » / « En patrouille » | [ ] | [ ] |
| QrX16 « Rapatriement vers l'hélisurface » | Demande de confirmation ; « Annuler » ne fait rien | [ ] | [ ] |
| QrX16 « Confirmer le rapatriement » | État « En route », trajet en pointillés rouges, QrX16 rejoint l'hélisurface ; rapport « Rapatriement demandé » dans le QG | [ ] | [ ] |
| QrX16 « Retour au camp » | QrX16 revient au camp | [ ] | [ ] |
| Commande sur un appareil | Le même mouvement apparaît sur la carte de l'autre appareil | [ ] | [ ] |
| Alerte chaleur | Bannière orange « Chaleur élevée » ou rouge « Risque de coup de chaleur » quand la ressentie dépasse 32 / 41 °C | [ ] | [ ] |
| Retour sensoriel | Bip sonore (après un premier toucher) ; vibration sur téléphone Android | [ ] | [ ] |
| « J'ai compris » | La bannière disparaît ; l'alerte apparaît « acquittée » dans le QG | [ ] | [ ] |

## Missions

| Test | Résultat attendu | PC | Téléphone |
|---|---|---|---|
| Vue « Aujourd'hui » | 10 protocoles, triés : en retard (rouge), à faire, faits (vert) | [ ] | [ ] |
| Bandeau de conformité | Taux sur 7 jours (« – » tant que rien n'est dû), jour de mission, compteurs | [ ] | [ ] |
| Ouvrir « Bilan de santé du matin » | Déroulé avec 4 étapes et champs numériques ; « Terminer » grisé | [ ] | [ ] |
| Saisir 36,8 °C | Champ vert, « Normal : 36 à 37,5 °C » | [ ] | [ ] |
| Saisir 38,2 °C | Champ rouge, « Hors plage » | [ ] | [ ] |
| Remplir toutes les étapes, toucher « Terminer » | Retour à la liste, message « rapport envoyé au QG », tâche en vert | [ ] | [ ] |
| Avec une mesure hors plage | Bannière orange « Mesure hors plage » ; rapport avec l'anomalie dans le QG | [ ] | [ ] |
| Démo > « Avancer d'un jour » | Horloge de démo affichée ; les tâches non faites passent en retard ; une alerte « En retard » par tâche, sans répétition | [ ] | [ ] |
| Recharger la page | Historique et statuts conservés | [ ] | [ ] |
| Démo > « Revenir à l'heure réelle » puis « Effacer l'historique » | Retour à l'état initial | [ ] | [ ] |
| Utilisation d'une main | Toutes les actions accessibles avec le pouce | — | [ ] |

## Sortie

| Test | Résultat attendu | PC | Téléphone |
|---|---|---|---|
| Plan par défaut | 4 j, difficile, à pied ; eau 40 L | [ ] | [ ] |
| Changer la durée (− / +) | Quantités et poids recalculés (1 à 10 jours) | [ ] | [ ] |
| Choisir « Avec QrX16 » | Kit de réparation QrX16 ajouté ; batterie de QrX16 vérifiée | [ ] | [ ] |
| Charge à pied > 25 kg | Point de vigilance « emmener QrX16 » | [ ] | [ ] |
| Sac incomplet | « ⛔ N points bloquants », bouton « Valider le départ » grisé | [ ] | [ ] |
| Tout cocher | Il reste « Radio VHF : batterie 40 %, 60 % requis » | [ ] | [ ] |
| « Recharger » la radio | Badge vert, « ✓ Tout est prêt » | [ ] | [ ] |
| « Valider le départ » | Écran « Sortie validée » ; rapport « Départ en sortie validé » dans le QG | [ ] | [ ] |
| Recharger la page | Sac et batteries conservés | [ ] | [ ] |

## Vigilance

| Test | Résultat attendu | PC | Téléphone |
|---|---|---|---|
| Premier test de réflexes (5 essais) | « enregistré comme référence » ; référence affichée | [ ] | [ ] |
| Toucher avant le vert | Zone rouge « Trop tôt ! », l'essai est refait | [ ] | [ ] |
| Deuxième test, réponses lentes | Score < 50 en rouge ; bannière « Vigilance en baisse » | [ ] | [ ] |
| « Activer » la surveillance | Capteurs « Actifs » sur téléphone ; « Indisponibles » sur PC ; compte à rebours du prochain contrôle | [ ] | [ ] |
| Marcher avec le téléphone | Le nombre de pas augmente | — | [ ] |
| Démo > « Simuler une chute » | Alerte « Chute détectée » puis écran « Tout va bien ? » (30 s) | [ ] | [ ] |
| Démo > « Simuler 2 min d'immobilité » | Écran « Tout va bien ? » | [ ] | [ ] |
| Démo > « Contrôle immédiat (15 s) », répondre | « Je vais bien » ferme l'écran ; rapport « Contrôle de vigilance OK » dans le QG | [ ] | [ ] |
| Démo > « Contrôle immédiat (15 s) », ne pas répondre | Écran rouge après 15 s ; alerte « Explorateur sans réponse » | [ ] | [ ] |
| Démo > « Envoyer un signal de vie » | Rapport « Signal de vie manuel » dans le QG | [ ] | [ ] |

## QG (deux appareils : téléphone explorateur + PC QG)

| Test | Résultat attendu | PC | Téléphone |
|---|---|---|---|
| Sans données (serveur juste redémarré) | Statut « Aucune donnée » | [ ] | [ ] |
| Après un rapport | Statut « ✓ Tout va bien », dernier signe de vie mis à jour | [ ] | [ ] |
| Vigilance < 50 | Statut « ⚠ À surveiller » | [ ] | [ ] |
| Plus de 3 min sans rapport | Statut « ⚠ À surveiller » | [ ] | [ ] |
| Explorateur sans réponse | Statut « 🚨 Urgence » avec le message de l'alerte | [ ] | [ ] |
| Courbe des réflexes | Visible après 2 tests de réflexes | [ ] | [ ] |
| Temps réel | Une action sur le téléphone apparaît sur le PC en quelques secondes | [ ] | [ ] |

## Mode autonome

| Test | Résultat attendu | PC | Téléphone |
|---|---|---|---|
| Couper le réseau (DevTools > Network > Offline, ou mode avion) | Badge « Hors ligne » ; après ~4 s, badge « ● Mode autonome » (orange) ; capteurs et alertes continuent | [ ] | [ ] |
| Rétablir le réseau | Retour à « ● Liaison QG », badge « Hors ligne » disparu | [ ] | [ ] |

## Application installable (PWA)

| Test | Résultat attendu | PC | Téléphone |
|---|---|---|---|
| DevTools > Application > Manifest | Nom « Namib Cockpit », icônes 192 et 512 px, aucune erreur | [ ] | — |
| Installer l'application (menu du navigateur > Installer / Ajouter à l'écran d'accueil) | Icône Namib Cockpit ; l'app s'ouvre en plein écran sur le Cockpit | [ ] | [ ] |
| Après un premier chargement, couper le réseau et recharger | L'application s'affiche quand même, en « Mode autonome » ; la carte déjà vue reste visible | [ ] | [ ] |
| Données conservées hors ligne | Missions, sortie et référence de réflexes toujours présentes | [ ] | [ ] |
