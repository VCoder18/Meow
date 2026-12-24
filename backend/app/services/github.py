"""GitHub profile enrichment with a 24h cache and a hard timeout.

The offer must never break because api.github.com is slow or rate-limited, so:
  1. fresh cache  -> served immediately
  2. otherwise    -> one attempt with a 5s timeout
  3. failure      -> stale cache if we have one, else an empty "unavailable" payload
"""

from datetime import UTC, datetime, timedelta

import httpx
from sqlalchemy.orm import Session

from ..config import settings
from ..models import GithubCache

CACHE_TTL = timedelta(hours=24)
TIMEOUT_SECONDS = 5.0
API = "https://api.github.com"


def _headers() -> dict:
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "stagetrack"}
    if settings.github_token:
        headers["Authorization"] = f"Bearer {settings.github_token}"
    return headers


def _is_fresh(fetched_at: datetime) -> bool:
    if fetched_at.tzinfo is None:
        fetched_at = fetched_at.replace(tzinfo=UTC)
    return datetime.now(UTC) - fetched_at < CACHE_TTL


async def _fetch_from_github(username: str) -> dict:
    async with httpx.AsyncClient(timeout=TIMEOUT_SECONDS, headers=_headers()) as client:
        profile = await client.get(f"{API}/users/{username}")
        if profile.status_code == 404:
            raise LookupError("GitHub user not found")
        profile.raise_for_status()
        repos = await client.get(
            f"{API}/users/{username}/repos", params={"sort": "updated", "per_page": 30}
        )
        repo_list = repos.json() if repos.status_code == 200 else []

    data = profile.json()
    languages = sorted({repo["language"] for repo in repo_list if repo.get("language")})
    top_repos = sorted(repo_list, key=lambda repo: repo.get("stargazers_count", 0), reverse=True)[
        :5
    ]
    return {
        "login": data.get("login", username),
        "name": data.get("name") or "",
        "bio": data.get("bio") or "",
        "avatar_url": data.get("avatar_url") or "",
        "public_repos": data.get("public_repos", 0),
        "followers": data.get("followers", 0),
        "languages": languages,
        "top_repos": [
            {
                "name": repo.get("name", ""),
                "url": repo.get("html_url", ""),
                "stars": repo.get("stargazers_count", 0),
                "language": repo.get("language") or "",
            }
            for repo in top_repos
        ],
    }


async def enrich(db: Session, username: str) -> dict:
    username = username.strip()
    if not username:
        return {"source": "empty"}

    cached = db.get(GithubCache, username)
    if cached and _is_fresh(cached.fetched_at):
        return {"source": "cache", **cached.payload, "fetched_at": cached.fetched_at}

    try:
        payload = await _fetch_from_github(username)
    except (httpx.HTTPError, LookupError):
        if cached:
            return {"source": "stale", **cached.payload, "fetched_at": cached.fetched_at}
        return {"source": "unavailable"}

    if cached:
        cached.payload = payload
        cached.fetched_at = datetime.now(UTC)
    else:
        db.add(GithubCache(username=username, payload=payload))
    db.commit()
    return {"source": "github", **payload, "fetched_at": datetime.now(UTC)}
