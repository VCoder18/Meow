# Rapport de Sprint 2 — Semaines 3 et 4

## Objectifs du sprint

- Candidature en un clic et machine à états stricte.
- Score de correspondance normalisé, affiché côté étudiant et côté entreprise.
- Pipeline de candidatures côté entreprise (colonnes par statut, fiche candidat).
- Import CSV/JSON des écoles et spécialités avec rapport de rejet.
- Enrichissement GitHub avec cache 24 h, timeout et repli.
- Tests unitaires et d'intégration complets, CI verte, déploiement en ligne.
- Documentation : 6 diagrammes UML, ADR, guide de déploiement, rapports de sprint.

## Tâches accomplies

| Membre | Rôle | Tâches |
| --- | --- | --- |
| Membre 1 | Backend | `application_state.py`, routes candidatures, score de matching, import CSV/JSON (`services/importer.py`), cache GitHub, tests d'intégration, migration |
| Membre 2 | Frontend | Écrans offres / détail, candidatures, tableau de bord entreprise, éditeur d'offre, pipeline, fiche candidat, profil entreprise, bannière cold start |
| Membre 3 | Qualité & doc | Jeu de données de démonstration, 6 diagrammes UML, ADR, `DEPLOYMENT.md`, CI (lint + tests + build), déploiement Vercel/Render/Neon, rapport de sprint |

## Obstacles rencontrés

- **Cold start Render** : la première requête dépasse 30 s. Sans retour visuel,
  l'utilisateur croit à une panne.
- **Transitions de statut** : le frontend proposait toutes les valeurs ; le
  serveur refusait ensuite. Il fallait exposer les seules transitions légales.
- **Fichier d'import volontairement sale** : lignes vides, casse incohérente,
  doublons, colonnes manquantes. Un simple `csv.DictReader` plantait.
- **Cache GitHub** : le rate limit anonyme (60 req/h) épuisait les tests manuels.
- **Double candidature** : deux clics rapides créaient deux lignes avant le
  contrôle applicatif.

## Changement de cap et leçons apprises

1. **Glisser-déposer → boutons « transitions autorisées ».** Nous voulions un
   Kanban avec glisser-déposer. Le serveur étant la source de vérité, le
   frontend reçoit désormais `allowed_next` et n'affiche que les boutons
   possibles. Moins spectaculaire, mais aucune action ne peut échouer après coup.
2. **Le score ne filtre pas les offres.** Nous voulions masquer les offres sous
   40 %. C'était une erreur produit : un étudiant peut progresser, et le score
   n'est pas une vérité. Décision : le score est un indicateur, jamais un
   couperet ; seule l'école ciblée bloque la candidature.
3. **Unicité en base, pas seulement en code.** Après un double clic reproduit en
   test, la contrainte `(offer_id, student_id)` a été ajoutée. Le contrôle
   applicatif reste, mais la base garantit l'invariant.

**Leçon retenue :** une règle métier doit vivre à un seul endroit et être
protégée par la base quand elle est structurelle. Les duplications de logique
sont la première source de bugs dans ce projet.
