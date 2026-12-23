<p align="center"><img src="assets/banner.svg" alt="Moulinette retraite IEG" width="100%"></p>

<h1 align="center">Moulinette retraite IEG</h1>

<p align="center">
  <a href="https://fff3347.github.io/MoulinetteRetraiteIEG/"><img src="https://img.shields.io/badge/GitHub%20Pages-en%20ligne-brightgreen" alt="Page en ligne"></a>
  <img src="https://img.shields.io/badge/version-3.5.9%20production-brightgreen" alt="Version 3.5.9 — production">
  <img src="https://img.shields.io/badge/100%25-client--side-047857" alt="100% côté client">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-CC--BY--NC--4.0-orange" alt="Licence CC BY-NC 4.0"></a>
  <a href="https://github.com/FFF3347/MoulinetteRetraiteIEG/actions/workflows/ci.yml"><img src="https://github.com/FFF3347/MoulinetteRetraiteIEG/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
</p>

Outil HTML autonome pour estimer les conditions et la date de départ à la retraite d'un agent des IEG (Industries Électriques et Gazières), à partir de ses propres documents. **Outil non officiel : seule la CNIEG fait foi.**

## 🚀 Démarrage rapide

👉 **[Version de production (V3.5.9)](https://fff3347.github.io/MoulinetteRetraiteIEG/)** · 🏠 **[Page d'accueil du projet](accueil.html)**. La V3.5.9 est publiée en production.

1. Glissez vos PDF (C01, relevé de carrière, CRI, CET, MDPH) : les champs se remplissent automatiquement (bordure verte = à vérifier).
2. Complétez le profil si besoin.
3. Lisez la **date de départ retenue** en tête de résultats, explorez les voies et testez le **simulateur de scénarios**.

## 🧭 Comment ça marche

<p align="center"><img src="docs/architecture.svg" alt="Schéma de fonctionnement" width="100%"></p>

Tout est calculé dans votre navigateur : rien n'est envoyé ni enregistré.

## ✨ Ce que fait l'outil
- Lit des PDF (glisser-déposer, détection automatique du type, OCR déclenché page par page pour les PDF mixtes, bibliothèques chargées à la demande) et remplit les champs : trimestres, bonifications, **trimestres enfants réputés cotisés à vérifier manuellement (maximum 2, décret 2026-700 ; contrôle anti-double comptage avec le total tous régimes)**, **repos compensateurs sommés sur toutes les lignes RC du CRI**, soldes congés/CET.
- Barème handicap **pré-rempli uniquement pour les générations couvertes** (tableau CNIEG 2024/13, avec des seuils qui varient selon la génération et l’âge) ; aucune valeur de substitution n'est appliquée si le barème manque.
- Scénario handicap : distingue les périodes administrativement reconnues des difficultés de santé antérieures, permet de renseigner la fin de reconnaissance et bloque une projection qui dépasserait cette période ; sans date de fin, la continuité est une hypothèse explicite. La case « Antériorité reconnue par la commission CNIEG » est décochée par défaut ; seuls les trimestres cotisés admis et saisis séparément sont ajoutés au scénario si la décision officielle est obtenue. La situation de référence reste inchangée.
- Calcule les voies âge légal et carrière longue ; les bonifications de services actifs ne sont pas comptées par défaut dans la durée cotisée carrière longue (variante séparée à confirmer auprès de la CNIEG). Encadre les services actifs lorsque les dates de totalisation et l’ancienneté minimale IEG estimée sont disponibles. Le scénario handicap exige les trimestres cotisés pendant les périodes reconnues (le total tous régimes n'est pas réutilisé). La date la plus précoce reste indicative et doit être confirmée par la CNIEG.
- Trace la courbe du NR (toutes les C01 enchaînées) avec une projection linéaire à 60, 62 et 64 ans.
- Calcule la date d'envoi de la demande de mise en inactivité et le bonus pré-retraite, détaille les jours avant le départ (CET, congés, RTT, repos compensateurs), et fournit les valeurs à reporter dans e-VD.
- Compare les scénarios avec des colonnes explicites, distingue une voie nouvellement accessible d’un gain réel sur la meilleure date et explique l’évolution de la marge carrière longue. Les dates calculées des scénarios poste avec services actifs et handicap sont aussi ajoutées à la liste « Voie retenue ».
- Propose un **simulateur de scénarios** (poste en service actif à 100 %/50 %, handicap, trimestres enfants), des contrôles de cohérence entre documents et un dossier A4 exportable (sans nom ni numéro de sécurité sociale).

## 📄 Documents attendus (PDF)
| Document | Où le trouver |
|---|---|
| **Fiche C01** (une par contrat : AA, AB, AC…) | myElectricNetwork (Enedis) : [Ma situation RH → Consulter ma fiche carrière (C01)](https://www.myelectricnetwork.fr/group/enedis-ma-situation-rh) |
| **Relevé de carrière tous régimes** | [Info Retraite](https://www.info-retraite.fr/portail-info/home.html) |
| **Extrait GTA / CRI** | [GTA](https://pgi-ssl.edf.fr/gta/OpenhrCore/default.jsp) → onglet « Mes temps » → **Situation** → imprimer le **Compte rendu individuel** |
| **Relevé CET** | myElectricNetwork (Enedis) : [Ma situation RH → Consulter mon compte épargne temps (CET)](https://www.myelectricnetwork.fr/group/enedis-ma-situation-rh) |
| **Notification MDPH** (facultatif, voie handicap) | document personnel |

## 📦 Contenu du dépôt
- `accueil.html` : page d'accueil du projet (utilité, fonctionnalités, utilisation, confidentialité, sources, FAQ).
- `index.html` : l'outil (un seul fichier, règles intégrées ; bibliothèques PDF/OCR chargées à la demande depuis cdnjs).
- `data/rules.json` : documentation des règles utilisées, avec sources et indicateur de vérification. **Non lu par l'outil**, il sert de référence lors des mises à jour.
- `data/modele-donnees.json` : modèle de données normalisé (valeurs fictives).
- `assets/banner.svg` : bannière du README.
- `docs/architecture.svg` : schéma de fonctionnement.
- `docs/sources/` : copies locales des circulaires CNIEG citées (liens « copie locale » dans l'outil et le README).
- `docs/audit-2026-12-17.md` : audit initial ; `docs/audit-2026-12-21.md` : audit de fiabilisation V3.4.0 ; `docs/audit-2026-12-21-v3.5.6.md` : audit métier V3.5.6 ; `docs/audit-2026-12-21-v3.5.8.md` et `docs/audit-2026-12-21-v3.5.9.md` : audits métier successifs, dont l'état de production V3.5.9. `docs/cartographie-donnees.md` : cartographie reconstruite depuis le code de production V3.5.9 (documents, champs, extractions, calculs, limites et priorités).
- `CHANGELOG.md` : historique des versions (1.0 → 3.5.9).
- `src/career-model.js` : modèle et validateur isolés de carrière V3.7.0 (non branchés sur les calculs en phase A).
- `tests/` : tests de non-régression du moteur (`node tests/run-tests.js`), du modèle carrière (`node tests/career-model.test.js`) + validation statique (`python3 tests/validate.py`), exécutés en CI (`.github/workflows/ci.yml`).
- `.github/` : workflow CI + template de bug. `CONTRIBUTING.md` : procédure de contribution (tests obligatoires, confidentialité, bump de version).

## 🔄 Scénarios d'évolution de situation
Le simulateur permet de comparer une situation de référence à une hypothèse d'évolution. Pour le handicap, il distingue désormais la date de début des difficultés de santé, la date de RQTH et celle d'une reconnaissance d'au moins 50 %, ainsi que la disponibilité des justificatifs anciens. L'ancienneté médicale ne vaut pas reconnaissance administrative rétroactive : les trimestres antérieurs ne sont pas ajoutés automatiquement. L'éventuel examen par la commission nationale CNIEG est présenté comme une démarche conditionnelle, sans garantie de validation. Les données restent dans le navigateur.

## ❓ FAQ

**L'outil est-il officiel ?** Non. Seule la CNIEG fait foi ; toutes les estimations sont indicatives.

**Mes documents sont-ils envoyés quelque part ?** Non. Tout est lu et calculé dans votre navigateur ; rien n'est envoyé ni enregistré. Seules les bibliothèques techniques (pdf.js, Tesseract) sont chargées depuis internet, à la demande.

**Que signifient les bordures vertes ?** Ce sont les champs remplis automatiquement à partir de vos PDF : vérifiez-les avant de vous fier aux résultats.

**Quels documents importer ?** Voir le tableau « Documents attendus » ci-dessus. La checklist sous la zone de dépôt vous indique lesquels sont déjà reconnus.

**Pourquoi le total des repos compensateurs (RC) change selon les CRI ?** Le CRI peut comporter plusieurs lignes RC (HS 150 %, 175 %, 200 %, 225 %…). La moulinette somme **toutes** les lignes du tableau « Soldes RC ».

**En quoi diffère-t-elle d'e-VD ?** e-VD ne propose pas de simulateur de scénarios : ici, vous comparez votre situation à une hypothèse (poste en service actif, handicap, trimestres enfants) et voyez immédiatement l'impact sur la date de départ.

**« Exporter le dossier » ou « Imprimer » ?** « Imprimer » imprime la page écran ; « Exporter le dossier » génère un dossier A4 propre, complet et anonymisé (sans nom ni n° de sécurité sociale), imprimable ou enregistrable en PDF.

**Puis-je l'utiliser hors ligne ?** Oui : ouvrez `index.html` localement. L'import PDF/OCR nécessite toutefois une connexion (chargement des bibliothèques).

**Comment renseigner les trimestres enfants réputés cotisés ?** La détection d'une ligne « majoration / bonification pour enfants » dans un PDF ne préremplit plus ce champ. Vérifiez que les trimestres vous sont personnellement attribués, qu'ils sont admissibles au titre de la carrière longue et qu'ils ne sont pas déjà compris dans T0. Saisissez uniquement le nombre justifié, dans la limite de **2 trimestres** pour les pensions prenant effet à compter du 01/09/2026 (décret n° 2026-700). La déclaration d'un enfant ou les droits attribués à l'autre parent ne suffisent pas.

**Le barème handicap est-il intégré ?** Oui : le simulateur pré-remplit le nombre de trimestres requis selon l'âge visé (circulaire CNIEG 2024/13). Il faut aussi saisir séparément les trimestres effectivement cotisés pendant une période de handicap reconnue ; le total de carrière tous régimes ne suffit pas. La projection future suppose 4 trimestres cotisés par an. Le résultat détaille séparément la date d'âge minimal, l'atteinte de la durée cotisée et la date finalement retenue ; 55 ans est un seuil d'ouverture, pas une garantie de départ à cet âge.

**Comment signaler un bug ou une incohérence ?** Via les *Issues* de ce dépôt, en précisant la voie de départ concernée et les documents utilisés (anonymisés).

## ⚠️ Limites connues
Durée cotisée en situation de handicap à saisir manuellement ; durée de services actifs et ancienneté IEG à confirmer sur le relevé CNIEG (les dates de totalisation ne sont pas toutes modélisées) ; palier 1 pour les générations 1975+ confirmé dans un cas individuel mais non généralisé automatiquement ; catégories/plafonds de trimestres réputés cotisés carrière longue à vérifier ; bonifications services actifs et trimestres enfants à confirmer selon le dossier ; règles CET et bonus pré-retraite issues de documents internes, à valider avec les RH ; pas de calcul du montant de la pension ni de la décote.

## 🔒 Confidentialité
Tout est calculé dans le navigateur : **rien n'est envoyé ni enregistré** (hors chargement à la demande des bibliothèques depuis cdnjs). Ne saisissez ni nom ni numéro de sécurité sociale. Ne déposez jamais de documents personnels dans ce dépôt (voir `.gitignore`) ; les captures et exemples doivent être anonymisés.

## 📚 Sources officielles (cliquables)
- **CNIEG** : [âge légal](https://www.cnieg.fr/accueil/information/reforme-retraite/reforme-age-depart.html) · [carrière longue](https://www.cnieg.fr/accueil/actif/age-depart/depart-anticipe-carriere-longue.html) · [services actifs](https://www.cnieg.fr/accueil/actif/age-depart/depart-anticipe-service-actif.html) · [durée d'assurance requise](https://www.cnieg.fr/accueil/information/reforme-retraite/reforme-montant-retraite.html) · [ouverture du droit](https://www.cnieg.fr/accueil/reglementation/particulier/droit-retraite/ouverture-droit.html) · [handicap](https://www.cnieg.fr/accueil/reglementation/particulier/droit-retraite/ouverture-droit/depart-anticipe-lie-handicap.html) · [circulaire 2024/13 (PDF)](https://www.cnieg.fr/files/live/sites/portail/files/documents/Juridique/circulaire2024/J-Circulaire2024_13_Depart_salarie_situation_handicap.pdf) ([copie locale](docs/sources/circulaire-2024-13-depart-handicap.pdf)) · [tableau cotisée handicap](https://www.cnieg.fr/accueil/reglementation/particulier/droit-retraite/ouverture-droit/depart-anticipe-lie-handicap/tabeau-duree-assurance-handicap.html) · [actualités](https://www.cnieg.fr/accueil/actualites.html)
- **Légifrance** : [statut national du personnel des IEG](https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000689892) · [décret n° 2026-700 (trimestres enfants, effet 01/09/2026)](https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000054569123)
- **Info Retraite** : [relevé de carrière tous régimes](https://www.info-retraite.fr/portail-info/home.html)
- **Service-public** : [actualité bonifications enfants 2026](https://www.service-public.gouv.fr/particuliers/actualites/A19025)
- **SGE des IEG** : [accords de branche](https://sgeieg.fr/)

## 📜 Licence
[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) — partage autorisé avec attribution, **usage non commercial uniquement** (texte intégral dans [LICENSE](LICENSE)). © 2026 FFF3347.
