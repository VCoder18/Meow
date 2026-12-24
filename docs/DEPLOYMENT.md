# Déploiement — DZ-StageTrack

Trois services gratuits, sans carte bancaire : **Neon** (PostgreSQL),
**Render** (API FastAPI), **Vercel** (frontend React).

> Remplacez `OWNER/REPO` par le dépôt GitHub réel et `stagetrack` par le nom de
> votre choix d'application dans les URL ci-dessous.

---

## 1. Base de données — Neon (ou Supabase)

1. Créer un projet Neon gratuit, région proche (Europe).
2. Copier la chaîne de connexion **pooled** et la convertir pour psycopg 3 :
   `postgresql+psycopg://USER:PASSWORD@HOST/DB?sslmode=require`
   (Supabase : onglet *Database → Connection string → URI*).
3. Conserver cette URL : elle devient `DATABASE_URL` sur Render.

Aucune table n'est créée à la main : `alembic upgrade head` s'en charge.

---

## 2. API — Render (Web Service gratuit)

1. *New → Web Service*, connecter le dépôt GitHub, **Root Directory** :
   `backend`.
2. Build : `pip install -r requirements.txt`
3. Start : `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   (ou simplement laisser `render.yaml` le faire).
4. Variables d'environnement :

| Variable | Exemple | Rôle |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql+psycopg://…` | base Neon/Supabase |
| `JWT_SECRET` | `python -c "import secrets;print(secrets.token_urlsafe(48))"` | signature des JWT |
| `JWT_MINUTES` | `120` | durée de vie d'un token |
| `CORS_ORIGINS` | `https://stagetrack.vercel.app` | liste blanche CORS |
| `AUTO_CREATE` | `0` | les migrations gèrent le schéma |
| `ENVIRONMENT` | `production` | refuse le secret JWT par défaut |
| `GITHUB_TOKEN` | *(optionnel)* | 5 000 req/h au lieu de 60 |
| `ADMIN_TOKEN` | *(optionnel)* | active l'import CSV/JSON |

5. Health check : `/health`. Le service gratuit s'endort après 15 min ; le
   premier appel suivant prend ~30 s, c'est normal.
6. Une fois déployé, vérifier `https://<service>.onrender.com/docs` et
   `/health`.

### Données de démonstration

Dans le *Shell* Render (ou en local contre la base de prod) :

```bash
cd backend
python -m app.seed
```

Le script est idempotent. Il importe aussi `data/schools.csv` (fichier
volontairement « sale ») et affiche le rapport des lignes rejetées.

---

## 3. Frontend — Vercel

1. *Add New → Project*, importer le dépôt, **Root Directory** : `frontend`.
2. Framework preset : **Vite**. Build : `npm run build`. Output : `dist`.
3. Variable d'environnement :

| Variable | Valeur |
| --- | --- |
| `VITE_API_URL` | `https://<service>.onrender.com` |

4. `frontend/vercel.json` réécrit toutes les routes vers `index.html` : le
   rafraîchissement d'une page comme `/offers/3` fonctionne.
5. Après le premier déploiement, reporter l'URL Vercel dans `CORS_ORIGINS` sur
   Render, puis redéployer l'API.

---

## 4. Ordre recommandé

1. Neon → 2. Render (avec `DATABASE_URL`) → 3. Vercel (avec `VITE_API_URL`)
→ 4. mise à jour de `CORS_ORIGINS` → 5. seed → 6. vérification finale.

## 5. Vérification de fin de déploiement

- `GET /health` → `{"status":"ok"}`
- `/docs` liste 19 routes
- connexion avec un compte de démonstration
- une offre ciblée sur une autre école est bien refusée (403)
- un saut d'étape sur une candidature renvoie 409
- le score affiché correspond au pourcentage de compétences couvertes

## 6. Dépannage

| Symptôme | Cause probable | Correctif |
| --- | --- | --- |
| `JWT_SECRET must be set…` au démarrage | secret par défaut en production | définir `JWT_SECRET` |
| erreur CORS dans le navigateur | URL Vercel absente de `CORS_ORIGINS` | mettre à jour et redéployer |
| `relation "users" does not exist` | migration non jouée | start command avec `alembic upgrade head` |
| premier chargement très long | cold start Render | attendre ~30 s, la bannière l'explique |
| GitHub `unavailable` | rate limit / panne | normal, le cache périmé est servi |
