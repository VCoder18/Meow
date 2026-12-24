from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .db import engine
from .models import Base
from .routers import admin, applications, auth, companies, meta, offers, students


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Dev convenience only: production runs `alembic upgrade head` instead."""
    if settings.auto_create:
        Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="DZ-StageTrack API",
    description=(
        "Internship portal for Algerian students and companies: structured CV, "
        "school-targeted offers, one-click applications and a normalized skill match."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(students.router)
app.include_router(companies.router)
app.include_router(offers.router)
app.include_router(applications.router)
app.include_router(meta.router)
app.include_router(admin.router)


@app.get("/health", tags=["ops"])
def health() -> dict:
    """Kept tiny on purpose: the free Render instance wakes up after ~30s."""
    return {"status": "ok"}
