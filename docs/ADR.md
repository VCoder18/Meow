# Journal des décisions d'architecture (ADR)

Trois décisions structurent le projet. Chacune suit le même format : contexte,
options envisagées, décision, conséquences.

---

## ADR 1 — Modélisation et concurrence du cycle de candidature

**Contexte.** La contrainte métier imposée est un cycle strict
`Reçue → En étude → Entretien → Acceptée | Refusée`, avec un historique
consultable et l'interdiction de sauter une étape. Deux étudiants pourraient
aussi postuler « en même temps » à la même offre, et un même étudiant pourrait
double-cliquer sur « Postuler ».

**Options envisagées.**

1. **Cinq tables** (une par statut) : reflète le cycle dans le schéma, mais rend
   chaque requête conditionnelle et l'historique difficile à reconstituer.
2. **Cinq colonnes booléennes** (`is_reviewed`, `is_interview`…) : autorise des
   états incohérents (deux booléens vrais).
3. **Une colonne `status` + une table d'événements + une fonction de garde**
   (retenue).

**Décision.** `applications.status` porte l'état courant, `application_events`
est un journal append-only (`from_status`, `to_status`, `actor_id`, date). Une
seule fonction, `ensure_transition(current, target)`, contient la table des
transitions autorisées ; elle lève `InvalidTransition`, que la route traduit en
**409 Conflict**. La règle « une candidature par offre et par étudiant » est
protégée par une contrainte d'unicité `(offer_id, student_id)` en base, pas
seulement par un `SELECT` applicatif : même en cas de double clic, la seconde
insertion échoue.

**Conséquences.** Le diagramme d'états est la source de vérité et se lit dans un
seul fichier (`services/application_state.py`). Changer une règle = changer une
ligne. L'historique est complet sans trigger SQL. En contrepartie, les statuts
sont des chaînes : elles sont validées par la garde, jamais par le type de
colonne.

---

## ADR 2 — Intégration GitHub : cache, timeout et dégradation

**Contexte.** L'enrichissement du profil appelle `api.github.com`, qui peut être
lent, rate-limité (60 requêtes/heure sans token) ou indisponible. Une panne de
GitHub ne doit jamais empêcher un étudiant d'enregistrer son profil ni de
postuler.

**Options envisagées.**

1. Appel direct à chaque affichage : simple, mais lent et bloquant.
2. File d'attente / tâche de fond (Celery, cron) : trop lourd pour un hébergement
   gratuit et un projet de 4 semaines.
3. **Table de cache `github_cache` + timeout court + repli** (retenue).

**Décision.** Le service `enrich()` lit d'abord la table : un payload de moins de
24 h est servi immédiatement (`source: "cache"`). Sinon, un unique appel HTTP
avec un timeout de 5 s. En cas de succès, le cache est remplacé. En cas
d'échec, le cache périmé est renvoyé (`source: "stale"`), ou un payload vide
(`source: "unavailable"`). Le frontend affiche la provenance et continue de
fonctionner. Les mêmes principes s'appliquent à l'import de référentiels :
fichier « sale » accepté, nettoyage ligne par ligne, rapport des lignes rejetées
avec numéro de ligne et raison.

Côté base, les colonnes filtrées ou triées sont indexées : `users.email`,
`users.role`, `offers.is_active`, `offers.company_id`,
`applications.student_id`, `applications.status`, `student_profiles.school_id`.
Les relations utilisées dans les listes sont chargées en `selectin` pour éviter
le N+1.

**Conséquences.** Le profil reste utilisable hors ligne. Le coût est un appel
réseau au pire toutes les 24 h par utilisateur. Le cache étant une table, il
survit aux redémarrages Render (contrairement à un cache mémoire).

---

## ADR 3 — Sécurité et adaptation à l'hébergement gratuit

**Contexte.** Le cahier des charges exige JWT, bcrypt/argon2, RBAC strict,
validation Pydantic, CORS maîtrisé, et un déploiement 100 % gratuit
(Vercel + Render + Neon/Supabase).

**Options envisagées.**

1. Sessions serveur + cookies : robuste, mais complique le déploiement
   frontend/backend sur deux domaines différents.
2. **JWT portés par l'en-tête `Authorization` + bcrypt + dépendances RBAC**
   (retenue).
3. Déléguer l'authentification à un fournisseur externe : hors périmètre du
   projet et dépendance payante dès que l'on sort du gratuit.

**Décision.** Mots de passe hachés avec `bcrypt` (coût par défaut), jamais
stockés ni journalisés en clair. JWT HS256 signé par `JWT_SECRET`, durée de vie
configurable (`JWT_MINUTES`), refusé au démarrage en production si le secret par
défaut est encore utilisé. Les routes sont protégées par des dépendances
explicites (`get_current_user`, `require_student`, `require_company`) et chaque
ressource privée vérifie l'appartenance : une entreprise ne voit que ses offres
et ses candidatures, un étudiant que les siennes (404, pas 403, pour ne pas
révéler l'existence d'une ressource). CORS est une liste blanche issue de
`CORS_ORIGINS`. L'import massif est protégé par un jeton d'exploitation
`ADMIN_TOKEN` (désactivé si absent).

Pour l'hébergement : PostgreSQL gratuit chez Neon/Supabase (persistant), SQLite
en local pour démarrer sans dépendance. Render endort le service après 15 min :
`GET /health` reste trivial et le frontend affiche un message d'attente après
3,5 s. Aucun fichier n'est écrit sur le disque de Render (éphémère) : les images
sont des URL externes.

**Conséquences.** Le frontend et l'API peuvent vivre sur deux domaines sans
cookie partagé. La révocation d'un JWT n'est pas instantanée : la durée courte
(2 h par défaut) limite l'exposition. Toute nouvelle route privée doit déclarer
sa dépendance de rôle — c'est vérifié par les tests d'autorisation.
