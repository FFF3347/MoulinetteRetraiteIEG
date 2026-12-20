# Contribuer

Merci de contribuer à la Moulinette retraite IEG ! Quelques règles simples.

## 🔒 Confidentialité (règle d'or)
- **Jamais de document personnel dans le dépôt** : pas de C01, relevé, CRI, CET, MDPH, pas de nom, NNI ou n° de sécurité sociale. Le `.gitignore` bloque les PDF/images par défaut (seule exception : `docs/sources/*.pdf`, les circulaires officielles).
- Les fixtures de `tests/fixtures/` sont **synthétiques** (valeurs fictives) — ne jamais y coller de vrais extraits.
- Côté outil : aucune donnée n'est envoyée ni stockée (vérifier avant toute évolution).

## 🧪 Tests (obligatoires avant push)
```bash
node tests/run-tests.js     # moteur : extraction CRI/relevé, barèmes (HBAR), cohérence versions
python3 tests/validate.py  # HTML/JSON/SVG valides, versions cohérentes, liens locaux OK
```
La CI (`.github/workflows/ci.yml`) exécute les deux à chaque push/PR.

## 🔢 Procédure de version
1. Modifier `index.html` : `META.version` (le pied de page et la barre latérale se remplissent automatiquement).
2. Mettre à jour le badge dans `README.md` (`badge/version-X.Y.Z`).
3. Ajouter l'entrée dans `CHANGELOG.md` (en haut).
4. Lancer les tests, commit, push sur `main` (GitHub Pages publie automatiquement).

## 📚 Règles et sources
- `data/rules.json` documente chaque règle avec sa source et `verifie: true/false`. Toute nouvelle règle ou correction doit citer sa source officielle (CNIEG, Légifrance, circulaire) et la date de contrôle (`page_lue_le`, `controle_sources`).
- Les liens PDF cités doivent avoir une **copie locale** dans `docs/sources/` + lien « copie locale » dans l'outil et le README.
- Contrôles de cohérence web : refaire les vérifications (âge légal, carrière longue, services actifs, handicap, décret 2026-700…) à chaque mise à jour majeure.

## 🐛 Signaler un bug
Utilisez le template « Bug report » (`.github/ISSUE_TEMPLATE/`). Décrivez le résultat attendu vs obtenu et les **types** de documents utilisés — jamais de contenu nominatif.

## 📜 Licence
CC BY-NC 4.0 : toute contribution est publiée sous cette licence (usage non commercial).
