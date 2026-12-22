# V3.6.0 — feuille de route de la préversion

## Phase 1 — Provenance des champs importés

La préversion ajoute une traçabilité locale pour les valeurs extraites des PDF :
- nom du fichier source et type de document ;
- méthode d'extraction : texte PDF ou OCR ;
- nombre de pages OCR lorsque connu ;
- conservation de plusieurs sources lorsqu'un champ est renseigné à nouveau ;
- indication explicite lorsqu'une valeur extraite est ensuite modifiée manuellement.

La provenance est attachée aux champs concernés et consultable au survol. Elle est également exposée aux technologies d'assistance. Elle reste en mémoire dans le navigateur, n'est pas exportée et n'est pas envoyée à un service externe.

## Limites de cette phase

- Les pages exactes d'origine ne sont pas encore identifiées par les extracteurs.
- La méthode et le fichier source ne prouvent pas la justesse de la valeur extraite.
- La nature juridique des trimestres (cotisés, assimilés, réputés cotisés), leur régime, période et catégorie ne sont pas encore ventilés automatiquement.
- Aucun calcul de départ n'est modifié dans cette phase.

## Étape suivante

Concevoir une structure de carrière par période/régime/nature/catégorie, avec conservation du libellé source et validation explicite de l'utilisateur, avant de relier progressivement ces données aux règles carrière longue et handicap.
