# Moulinette retraite IEG

Outil HTML autonome pour estimer les conditions et la date de départ à la retraite d'un agent des IEG (Industries Électriques et Gazières), à partir de ses propres documents. **Outil non officiel : seule la CNIEG fait foi.**

## 🚀 Ouvrir l'outil

👉 **[Moulinette retraite IEG — utiliser en ligne](https://fff3347.github.io/MoulinetteRetraiteIEG/)** (GitHub Pages, aucune installation)

## Ce que fait l'outil
- Lit des PDF (glisser-déposer, détection automatique du type, OCR pour les scans) et remplit les champs.
- Calcule la date de départ en inactivité (1er du mois) pour chaque voie : âge légal, carrière longue (barème CNIEG), services actifs, handicap, avec la marge en trimestres.
- Trace la courbe du NR (toutes les C01 enchaînées) avec une projection linéaire à 60, 62 et 64 ans.
- Calcule la date d'envoi de la demande de mise en inactivité et le bonus pré-retraite, détaille les jours avant le départ (CET, congés, RTT, repos compensateurs), et fournit les valeurs à reporter dans e-VD.
- Propose un simulateur de scénarios, des contrôles de cohérence entre documents et un dossier A4 exportable (sans nom ni numéro de sécurité sociale).

## Documents attendus (PDF)
- **Fiche C01** (une par contrat : AA, AB, AC…) — myElectricNetwork (Enedis) : [Ma situation RH → Consulter ma fiche carrière (C01)](https://www.myelectricnetwork.fr/group/enedis-ma-situation-rh)
- **Relevé de carrière tous régimes** — [Info Retraite](https://www.info-retraite.fr/portail-info/home.html)
- **Extrait GTA / CRI** — [GTA](https://pgi-ssl.edf.fr/gta/OpenhrCore/default.jsp) → onglet « Mes temps » → **Situation** → imprimer le **Compte rendu individuel**
- **Relevé CET** — myElectricNetwork (Enedis) : [Ma situation RH → Consulter mon compte épargne temps (CET)](https://www.myelectricnetwork.fr/group/enedis-ma-situation-rh)
- **Notification MDPH** (facultatif, voie handicap) — document personnel

## Utilisation
- **En ligne** : [https://fff3347.github.io/MoulinetteRetraiteIEG/](https://fff3347.github.io/MoulinetteRetraiteIEG/) (publié depuis la branche `main` de ce dépôt via GitHub Pages).
- **Hors ligne** : ouvrir `index.html` dans un navigateur récent. Aucune installation. Les bibliothèques de lecture PDF et d'OCR sont chargées depuis internet (cdnjs). Rien n'est envoyé ni enregistré : tout est calculé dans le navigateur.

## Contenu du dépôt
- `index.html` : l'outil (un seul fichier, règles intégrées).
- `data/rules.json` : documentation des règles utilisées, avec sources et indicateur de vérification. **Non lu par l'outil**, il sert de référence lors des mises à jour.
- `data/modele-donnees.json` : modèle de données normalisé (valeurs fictives).
- `CHANGELOG.md` : historique des versions.

## Limites connues
Barème handicap non intégré ; prise en compte des bonifications de services actifs dans la durée cotisée et des trimestres enfants (décret n° 2026-700) à confirmer auprès de la CNIEG ; règles CET et bonus pré-retraite issues de documents internes, à valider avec les RH ; pas de calcul du montant de la pension ni de la décote.

## Confidentialité
Ne jamais déposer dans le dépôt : fiches C01, relevés, CRI, CET, notifications MDPH, ni aucun document personnel (voir `.gitignore`). Les captures et exemples doivent être anonymisés.

## Sources officielles
CNIEG (cnieg.fr), Info Retraite (info-retraite.fr), statut national du personnel des IEG (Légifrance), SGE des IEG (sgeieg.fr).

## Licence
[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) — partage autorisé avec attribution, **usage non commercial uniquement** (texte intégral dans [LICENSE](LICENSE)). © 2026 FFF3347.
