# Rapport de Sprint 1 — Semaines 1 et 2

## Objectifs du sprint

- Dépôt initialisé, `.gitignore`, `.env.example`, structure backend/frontend.
- Modèle de données complet et migrations Alembic.
- Authentification JWT + rôles (étudiant / entreprise).
- Profil étudiant structuré (identité, formations, expériences, compétences).
- CRUD des offres côté entreprise, avec ciblage par école.
- Premier jet des diagrammes UML et du Kanban.
- Pipeline CI squelettique (lint + tests backend).

## Tâches accomplies

| Membre | Rôle | Tâches |
| --- | --- | --- |
| Membre 1 | Backend | Modèles SQLAlchemy, migration initiale, `security.py` (bcrypt + JWT), routes `auth`, `students`, `companies`, `offers`, dépendances RBAC |
| Membre 2 | Frontend | Projet Vite + Tailwind, `AuthProvider`, écrans connexion / inscription, coquille de navigation, formulaire de profil et aperçu CV imprimable |
| Membre 3 | Qualité & doc | Schéma UML v1, `README`, configuration ESLint/Prettier, ruff/black, premiers tests de normalisation des compétences, tableau Kanban |

## Obstacles rencontrés

- **Normalisation des compétences** : « JS », « React.js » et « Node » doivent
  compter comme « javascript », « react », « node.js ». La première version
  comparait les chaînes brutes et donnait des scores faux.
- **Python 3.14** : `passlib` n'est plus maintenu pour les versions récentes ;
  le hachage a été réécrit directement sur la bibliothèque `bcrypt`.
- **Ciblage par école** : fallait-il filtrer les offres dans la requête SQL ou
  les marquer comme « non éligibles » ? Les deux ont un coût différent en UX.
- **Temps** : la modélisation UML a pris plus de place que prévu dans la
  première semaine.

## Changement de cap et leçons apprises

1. **Compétences : du texte libre à une table normalisée.** Nous voulions
   stocker `skills` comme une liste JSON sur le profil. Les tests ont montré que
   les doublons de casse faussaient le score. Décision : table `skills`
   (forme canonique unique) + table de liaison `student_skills`, et une fonction
   `normalize()` partagée par l'écriture et la lecture.
2. **Offres ciblées : marquer plutôt que masquer.** Nous voulions exclure les
   offres des autres écoles. Le changement : les afficher avec un badge
   « réservée à d'autres écoles » et bloquer seulement la candidature (403).
   L'étudiant comprend pourquoi, au lieu de croire à un bug.
3. **CI d'abord, pas à la fin.** Le pipeline a été posé dès la première semaine ;
   il a détecté des imports inutilisés et un formatage incohérent avant la revue.

**Leçon retenue :** écrire les tests de la règle métier avant l'interface. Les
deux corrections ci-dessus viennent directement de tests écrits trop tard.
