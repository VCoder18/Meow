# Modélisation UML — DZ-StageTrack

Six diagrammes, tous alignés sur le code réel (les fichiers concernés sont cités sous
chaque diagramme). Ils sont écrits en Mermaid : GitHub les rend directement.

---

## 1. Diagramme de cas d'utilisation

Périmètre du MVP : deux acteurs authentifiés (étudiant, entreprise), un acteur
d'exploitation (import des référentiels) et deux systèmes externes.

```mermaid
flowchart LR
    Etudiant(["Étudiant"])
    Entreprise(["Entreprise"])
    Operateur(["Opérateur (import)"])
    GitHub["API GitHub publique"]

    subgraph StageTrack["DZ-StageTrack"]
        UC1["Gérer son profil / CV structuré"]
        UC2["Consulter les offres et son score"]
        UC3["Postuler en 1 clic"]
        UC4["Suivre ses candidatures"]
        UC5["Publier et cibler une offre"]
        UC6["Faire avancer une candidature"]
        UC7["Consulter la fiche d'un candidat"]
        UC8["Importer écoles et spécialités"]
        UC9["Enrichir le profil depuis GitHub"]
    end

    Etudiant --> UC1
    Etudiant --> UC2
    Etudiant --> UC3
    Etudiant --> UC4
    Etudiant --> UC9
    Entreprise --> UC5
    Entreprise --> UC6
    Entreprise --> UC7
    Operateur --> UC8
    UC9 --> GitHub
    UC3 -.->|"inclut"| UC2
    UC6 -.->|"vérifie la machine à états"| UC4
```

Fichiers : `backend/app/routers/*.py`, `frontend/src/pages/*.tsx`.

---

## 2. Diagramme de classes (modèle de données persisté)

Il remplace le schéma ER : ce sont exactement les tables SQLAlchemy du projet.

```mermaid
classDiagram
    class User {
        +int id
        +string email
        +string password_hash
        +string role
        +string full_name
        +datetime created_at
    }

    class StudentProfile {
        +int user_id
        +string headline
        +string summary
        +string level
        +string city
        +string github_username
        +int school_id
        +int specialty_id
    }

    class Education {
        +int id
        +int student_id
        +string school
        +string degree
        +int start_year
        +int end_year
    }

    class Experience {
        +int id
        +int student_id
        +string title
        +string company
        +string start_date
        +string end_date
        +string description
    }

    class Skill {
        +int id
        +string canonical
    }

    class StudentSkill {
        +int student_id
        +int skill_id
    }

    class Company {
        +int user_id
        +string name
        +string sector
        +string city
        +string website
        +string logo_url
    }

    class School {
        +int id
        +string name
        +string city
    }

    class Specialty {
        +int id
        +int school_id
        +string name
    }

    class Offer {
        +int id
        +int company_id
        +string title
        +string description
        +string city
        +int duration_months
        +json required_skills
        +bool is_active
        +datetime created_at
    }

    class Application {
        +int id
        +int offer_id
        +int student_id
        +string status
        +string cover_message
        +datetime created_at
        +datetime updated_at
    }

    class ApplicationEvent {
        +int id
        +int application_id
        +string from_status
        +string to_status
        +int actor_id
        +datetime created_at
    }

    class GithubCache {
        +string username
        +json payload
        +datetime fetched_at
    }

    User "1" --> "0..1" StudentProfile : possède
    User "1" --> "0..1" Company : possède
    StudentProfile "1" --> "*" Education
    StudentProfile "1" --> "*" Experience
    StudentProfile "1" --> "*" StudentSkill
    Skill "1" --> "*" StudentSkill
    School "1" --> "*" Specialty
    School "1" --> "*" StudentProfile
    School "*" <--> "*" Offer : ciblage
    Company "1" --> "*" Offer
    Offer "1" --> "*" Application
    StudentProfile "1" --> "*" Application
    Application "1" --> "*" ApplicationEvent
```

Contraintes clés : `users.email` unique, `skills.canonical` unique,
`(school_id, name)` unique pour les spécialités, `(offer_id, student_id)` unique
pour les candidatures (une seule candidature par offre et par étudiant).

Fichier : `backend/app/models.py`.

---

## 3. Diagramme de séquence — mise à jour du profil + enrichissement GitHub

Le flux critique de l'axe « intégration externe » : appel réseau avec cache,
timeout et repli, sans jamais casser la mise à jour du profil.

```mermaid
sequenceDiagram
    autonumber
    actor E as Étudiant
    participant F as Frontend React
    participant A as API FastAPI
    participant S as Service compétences
    participant D as PostgreSQL
    participant G as api.github.com

    E->>F: enregistre son profil (compétences, école…)
    F->>A: PUT /api/students/me (JWT)
    A->>A: validation Pydantic + RBAC étudiant
    A->>S: normalize_all(compétences)
    S-->>A: tags canoniques (js -> javascript)
    A->>D: remplace profil, formations, expériences, tags
    D-->>A: OK
    A-->>F: 200 StudentProfileOut

    E->>F: clique « Enrichir depuis GitHub »
    F->>A: GET /api/students/me/github
    A->>D: SELECT github_cache WHERE username
    alt cache de moins de 24 h
        D-->>A: payload frais
        A-->>F: 200 {source: "cache"}
    else cache absent ou expiré
        A->>G: GET /users/{login} + /repos (timeout 5 s)
        alt GitHub répond
            G-->>A: profil + dépôts
            A->>D: UPSERT github_cache
            A-->>F: 200 {source: "github"}
        else erreur / timeout / rate limit
            alt cache périmé disponible
                A-->>F: 200 {source: "stale"} (données anciennes)
            else aucun cache
                A-->>F: 200 {source: "unavailable"}
            end
        end
    end
```

Fichiers : `backend/app/routers/students.py`, `backend/app/services/github.py`,
`backend/app/services/skills.py`, `frontend/src/pages/StudentProfile.tsx`.

---

## 4. Diagramme d'états-transitions — cycle d'une candidature

Une seule fonction décide des transitions autorisées ; tout le reste du code
l'appelle. Une transition illégale renvoie 409.

```mermaid
stateDiagram-v2
    [*] --> RECEIVED : candidature envoyée (1 clic)

    RECEIVED --> UNDER_REVIEW : étude du dossier
    RECEIVED --> REJECTED : refus

    UNDER_REVIEW --> INTERVIEW : convocation
    UNDER_REVIEW --> REJECTED : refus

    INTERVIEW --> ACCEPTED : accord des deux parties
    INTERVIEW --> REJECTED : refus après entretien

    ACCEPTED --> [*]
    REJECTED --> [*]

    note right of ACCEPTED
        État terminal : aucune transition
        sortante n'est autorisée.
    end note

    note right of REJECTED
        État terminal : aucune transition
        sortante n'est autorisée.
    end note
```

Interdits explicites (garde `ensure_transition`) : `RECEIVED → INTERVIEW`,
`RECEIVED → ACCEPTED`, toute sortie de `ACCEPTED` ou `REJECTED`, et tout statut
inconnu. Chaque transition valide écrit une ligne `application_events`.

Fichiers : `backend/app/services/application_state.py`,
`backend/app/routers/applications.py`.

---

## 5. Diagramme d'activité — filtrage par école + calcul du score

L'algorithme de la contrainte métier principale : éligibilité d'abord, score
ensuite, et aucun blocage de candidature basé sur le score.

```mermaid
flowchart TD
    Start([Ouvrir la liste des offres]) --> Role{Utilisateur<br/>entreprise ?}
    Role -->|oui| Own[Retourner ses offres<br/>+ nombre de candidatures]
    Role -->|non| Fetch[Charger les offres actives]
    Fetch --> Loop{Pour chaque offre}

    Loop --> Empty{Liste de compétences<br/>exigées vide ?}
    Empty -->|oui| Zero[score = 0<br/>matched = missing = vide]
    Empty -->|non| Normalize[Normaliser les deux listes<br/>casse, espaces, alias]

    Normalize --> Inter[Intersection des tags]
    Inter --> Score["score = round(100 × |inclus| / |exigés|)"]

    Zero --> Eligible
    Score --> Eligible{L'offre cible<br/>des écoles ?}
    Eligible -->|non| True[eligible = vrai]
    Eligible -->|oui| Member{L'école de l'étudiant<br/>est dans la liste ?}
    Member -->|oui| True
    Member -->|non| False[eligible = faux]

    True --> Applied{A déjà postulé ?}
    False --> Applied
    Applied --> Build[Construire l'élément :<br/>score, matched, missing,<br/>eligible, already_applied]
    Build --> Loop
    Loop -->|toutes traitées| End([Réponse JSON])

    Own --> End
```

Le score est un indicateur, pas un filtre : `eligible = faux` bloque la
candidature (403), un score bas ne la bloque pas.

Fichiers : `backend/app/services/skills.py`,
`backend/app/serializers.py`, `backend/app/routers/offers.py`.

---

## 6. Diagramme de déploiement (avec composants)

```mermaid
flowchart LR
    subgraph Client["Navigateur"]
        FE["Application React + Vite<br/>(build statique)"]
    end

    subgraph Vercel["Vercel — offre gratuite"]
        CDN["CDN / hébergement statique<br/>stagetrack.vercel.app"]
    end

    subgraph Render["Render — Web Service gratuit"]
        API["API FastAPI / Uvicorn<br/>JWT, RBAC, OpenAPI /docs"]
    end

    subgraph Neon["Neon / Supabase — PostgreSQL gratuit"]
        DB[("Base PostgreSQL<br/>users, offers, applications…")]
    end

    GH["api.github.com<br/>(profil public)"]

    FE -->|"HTTPS"| CDN
    CDN -->|"REST / JSON<br/>Authorization: Bearer"| API
    API -->|"TLS / psycopg 3"| DB
    API -->|"HTTPS, timeout 5 s"| GH
```

Points d'exploitation : `GET /health` pour le réveil Render, bannière de cold
start dans le frontend, aucune écriture sur le disque de Render (système de
fichiers éphémère), migrations jouées au démarrage (`alembic upgrade head`).

Fichiers : `render.yaml`, `frontend/vercel.json`, `backend/Dockerfile`,
`docs/DEPLOYMENT.md`.
