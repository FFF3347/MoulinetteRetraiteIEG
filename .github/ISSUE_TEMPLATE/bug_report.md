name: Bug report
about: Un résultat ou une extraction semble incorrect
description: "Décrivez le problème (résultat attendu vs obtenu)"
title: "[bug] "
labels: [bug]
body:
  - type: textarea
    id: quoi
    attributes:
      label: Que se passe-t-il ?
      description: Résultat attendu vs obtenu (date de départ, valeur de champ…)
    validations:
      required: true
  - type: textarea
    id: docs
    attributes:
      label: Documents utilisés (types uniquement, anonymisés)
      description: "Ex. : C01 ×2, relevé de carrière, CRI de décembre… Ne joignez JAMAIS de PDF contenant nom, NNI ou n° de sécurité sociale."
  - type: input
    id: version
    attributes:
      label: Version de l'outil
      description: Indiquée en bas de la page (ex. 3.3.5)
    validations:
      required: true
  - type: checkboxes
    id: privacy
    attributes:
      label: Confidentialité
      options:
        - label: Je n'ai déposé aucun document personnel ni donnée nominative dans ce ticket
    validations:
      required: true
