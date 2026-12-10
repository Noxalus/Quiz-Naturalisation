# Quiz Naturalisation

Application web (PWA) pour s'entraîner à l'**examen civique** de naturalisation française,
à partir du **Livret du citoyen** (édition mai 2026).

## Fonctionnalités

- **Quiz aléatoire** : 20 questions avec correction immédiate, explication et page du livret.
- **Quiz par thème** : les 6 grandes parties du livret, avec le taux de maîtrise de chacune.
- **Examen blanc** : format officiel, 40 questions en 45 minutes, réussite à 32 bonnes réponses.
- **Revoir mes erreurs** : reprend les questions ratées jusqu'à ce qu'elles soient réussies.
- Progression enregistrée sur l'appareil, fonctionne hors connexion, installable sur Android
  (Chrome, menu ⋮, « Ajouter à l'écran d'accueil »).

## Banque de questions

Les questions sont dans `data/raw/*.json`, un fichier par thème :

```json
{ "q": "Question", "c": ["Bonne réponse", "Mauvaise 1", "Mauvaise 2", "Mauvaise 3"], "e": "Explication", "p": 12 }
```

La **première réponse de `c` est toujours la bonne** (les choix sont mélangés à l'affichage) et `p` est la
page du livret. `npm run questions` valide les fichiers et génère `src/data/questions.json`.

## Développement

```bash
npm install
npm run dev      # serveur local
npm run build    # build de production dans dist/
```

Chaque push sur `main` déploie automatiquement sur GitHub Pages (`.github/workflows/deploy.yml`).

> Les questions ont été rédigées à partir du livret ; ce ne sont pas les questions officielles de l'examen.
