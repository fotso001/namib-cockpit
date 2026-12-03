# Workflow Git

Git Flow allégé pour une nuit de hackathon : une seule machine, mais un historique propre et une revue de code systématique.

## Branches

| Branche | Rôle | Règle |
|---|---|---|
| `main` | Production : ce qui est en ligne et rendu au jury | Jamais de commit direct. Reçoit uniquement des merges depuis `develop` (release) ou `hotfix/*` |
| `develop` | Intégration : la version de travail stable | Jamais de commit direct. Reçoit les merges des `feature/*` |
| `feature/<module>` | Une fonctionnalité ou un module | Part de `develop`, revient dans `develop` par merge request |
| `hotfix/<sujet>` | Correctif urgent en production | Part de `main`, revient dans `main` **et** `develop` |

Exemples de noms : `feature/cockpit`, `feature/sortie-checklist`, `feature/vigilance-reflexes`, `hotfix/carte-mobile`.

## Cycle d'une fonctionnalité

```bash
# 1. Partir d'un develop à jour
git switch develop
git pull

# 2. Créer la branche
git switch -c feature/sortie-checklist

# 3. Coder, commiter souvent (voir conventions ci-dessous)
git add -A
git commit -m "feat(sortie): calcul automatique des quantités d'eau"

# 4. Pousser et ouvrir la merge request vers develop en une commande
git push -u origin feature/sortie-checklist \
  -o merge_request.create \
  -o merge_request.target=develop \
  -o merge_request.remove_source_branch

# 5. Le navigateur relit la MR sur GitLab (téléphone ou écran) puis la merge
# 6. Revenir sur develop et récupérer le merge
git switch develop
git pull
```

**Une feature = un module ou une partie de module livrable en 1 à 2 h.** Plus long, on découpe.

## Release (mise en production)

À chaque jalon (fin d'un module stable) :

```bash
git switch develop && git pull
npm run typecheck && npm run build     # doit passer
git push origin develop \
  -o merge_request.create -o merge_request.target=main \
  -o merge_request.title="Release v0.X"
```

Après le merge dans `main` : taguer et déployer.

```bash
git switch main && git pull
git tag -a v0.X -m "Release v0.X : <résumé>"
git push origin v0.X
```

Versions prévues : `v0.1` squelette, `v0.2` cockpit, `v0.3` sortie, `v0.4` vigilance + QG, `v1.0` rendu final (avant 8h01).

## Hotfix

```bash
git switch main && git pull
git switch -c hotfix/<sujet>
# corriger, commiter
git push -u origin hotfix/<sujet> -o merge_request.create -o merge_request.target=main
# après merge : reporter le correctif dans develop
git switch develop && git pull && git merge --no-ff origin/main && git push
```

## Conventions de commit

Format [Conventional Commits](https://www.conventionalcommits.org/fr/) : `type(portée): description à l'impératif`.

| Type | Usage |
|---|---|
| `feat` | Nouvelle fonctionnalité |
| `fix` | Correction de bug |
| `style` | UI / CSS sans changement de logique |
| `refactor` | Réorganisation sans changement de comportement |
| `docs` | Documentation, README |
| `chore` | Configuration, dépendances, outillage |

Portées : `cockpit`, `alertes`, `sortie`, `missions`, `vigilance`, `qg`, `serveur`, `simulateur`, `regles`.

## Checklist avant chaque merge request

- [ ] `npm run typecheck` passe
- [ ] `npm run build` passe
- [ ] Testé dans le navigateur, et sur téléphone si l'écran est concerné
- [ ] Pas de `console.log` de debug ni de code commenté oublié
