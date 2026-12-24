"""Fill the database with a realistic demo: 6 students, 4 companies, 8 offers.

Run from backend/:  python -m app.seed
Re-running is safe: existing demo accounts are left untouched.
"""

from pathlib import Path

from sqlalchemy import select

from .db import SessionLocal, engine
from .models import (
    Application,
    ApplicationEvent,
    Base,
    Company,
    Education,
    Experience,
    Offer,
    School,
    Skill,
    Specialty,
    StudentProfile,
    StudentSkill,
    User,
)
from .security import hash_password
from .services.application_state import (
    ACCEPTED,
    INTERVIEW,
    RECEIVED,
    UNDER_REVIEW,
)
from .services.importer import apply_import, parse_schools_csv
from .services.skills import normalize_all

STUDENT_PASSWORD = "Student123!"
COMPANY_PASSWORD = "Company123!"

DATA_DIR = Path(__file__).resolve().parent.parent / "data"

STUDENTS = [
    (
        "Amine Belkacem",
        "amine@stagetrack.dz",
        "USTHB",
        "Informatique",
        "Master 1",
        "Alger",
        "Full-stack developer, React and FastAPI",
        ["JavaScript", "React", "Python", "FastAPI", "PostgreSQL", "Git"],
        "aminebelkacem",
    ),
    (
        "Yasmine Haddad",
        "yasmine@stagetrack.dz",
        "USTHB",
        "Intelligence Artificielle",
        "Master 2",
        "Alger",
        "Machine learning and data pipelines",
        ["Python", "Machine Learning", "Pandas", "SQL", "scikit-learn"],
        "yasminehaddad",
    ),
    (
        "Karim Ould Ali",
        "karim@stagetrack.dz",
        "ESI",
        "Sécurité Informatique",
        "Licence 3",
        "Alger",
        "Backend developer, security oriented",
        ["Python", "Django", "PostgreSQL", "Docker", "Linux"],
        "karimouldali",
    ),
    (
        "Nadia Cherif",
        "nadia@stagetrack.dz",
        "Université de Blida 1",
        "Informatique",
        "Master 1",
        "Blida",
        "Frontend developer, design systems",
        ["JavaScript", "React", "CSS", "Figma", "TypeScript"],
        "nadiacherif",
    ),
    (
        "Sofiane Mebarki",
        "sofiane@stagetrack.dz",
        "Université de Béjaïa",
        "Informatique",
        "Licence 2",
        "Béjaïa",
        "Mobile developer in training",
        ["Java", "Kotlin", "SQL", "Git"],
        "sofianemebarki",
    ),
    (
        "Imane Zerrouki",
        "imane@stagetrack.dz",
        "ESI",
        "Ingénierie des Systèmes d'Information",
        "Master 2",
        "Alger",
        "Data analyst, dashboards and reporting",
        ["Python", "SQL", "Power BI", "Excel", "Machine Learning"],
        "imanezerrouki",
    ),
]

COMPANIES = [
    (
        "Yassir Tech",
        "company@stagetrack.dz",
        "Mobilité",
        "Alger",
        "Produits de mobilité et paiement pour l'Algérie.",
        "https://yassir.com",
    ),
    (
        "Djezzy Digital",
        "djezzy@stagetrack.dz",
        "Télécoms",
        "Alger",
        "Équipe produit et data du premier opérateur mobile privé.",
        "https://djezzy.dz",
    ),
    (
        "Numidia Cloud",
        "numidia@stagetrack.dz",
        "Cloud",
        "Oran",
        "Hébergement et infogérance pour PME algériennes.",
        "https://numidia.cloud",
    ),
    (
        "Sahara Analytics",
        "sahara@stagetrack.dz",
        "Data",
        "Constantine",
        "Cabinet de conseil en données et visualisation.",
        "https://sahara-analytics.dz",
    ),
]

OFFERS = [
    (
        "Djezzy Digital",
        "Stage Ingénieur Frontend React",
        "Alger",
        4,
        ["JavaScript", "React", "CSS", "Git"],
        ["ESI"],
        "Participer à la refonte de l'espace client. Vous travaillerez avec l'équipe design sur un design system interne.",
    ),
    (
        "Djezzy Digital",
        "Stage Data Analyst",
        "Alger",
        3,
        ["SQL", "Python", "Excel", "Power BI"],
        [],
        "Construction de tableaux de bord pour le suivi commercial. Formation assurée sur notre stack.",
    ),
    (
        "Yassir Tech",
        "Stage Backend Python",
        "Alger",
        6,
        ["Python", "FastAPI", "PostgreSQL", "Docker"],
        [],
        "Renforcer l'équipe plateforme : API internes, tests automatisés, déploiement continu.",
    ),
    (
        "Yassir Tech",
        "PFE Machine Learning",
        "Alger",
        6,
        ["Python", "Machine Learning", "SQL"],
        ["USTHB", "ESI"],
        "Sujet PFE orienté prévision de la demande. Encadrement par un data scientist senior.",
    ),
    (
        "Numidia Cloud",
        "Stage DevOps Junior",
        "Oran",
        4,
        ["Docker", "Linux", "Python"],
        [],
        "Automatisation des déploiements clients, supervision et gestion des sauvegardes.",
    ),
    (
        "Numidia Cloud",
        "Stage Sécurité Applicative",
        "Oran",
        3,
        ["Python", "Linux", "Sécurité Informatique"],
        ["ESI"],
        "Audit interne des applications hébergées et durcissement des configurations.",
    ),
    (
        "Sahara Analytics",
        "PFE Data Visualisation",
        "Constantine",
        5,
        ["Python", "Power BI", "SQL"],
        [],
        "Concevoir un rapport interactif pour un client du secteur public.",
    ),
    (
        "Sahara Analytics",
        "Stage Développeur Fullstack",
        "Constantine",
        4,
        ["TypeScript", "React", "Node.js", "PostgreSQL"],
        [],
        "Développement d'une petite application de collecte terrain, du front à la base de données.",
    ),
]

APPLICATIONS = [
    ("amine@stagetrack.dz", "PFE Machine Learning", RECEIVED, "Je suis très motivé par ce sujet."),
    ("amine@stagetrack.dz", "Stage Backend Python", UNDER_REVIEW, ""),
    ("nadia@stagetrack.dz", "Stage Ingénieur Frontend React", INTERVIEW, "Disponible dès juin."),
    ("yasmine@stagetrack.dz", "PFE Machine Learning", ACCEPTED, "Sujet aligné avec mon mémoire."),
    ("imane@stagetrack.dz", "Stage Data Analyst", UNDER_REVIEW, ""),
    ("sofiane@stagetrack.dz", "Stage DevOps Junior", RECEIVED, ""),
]


def _get_or_create_user(db, email: str, role: str, full_name: str, password: str) -> User:
    user = db.scalar(select(User).where(User.email == email))
    if user is not None:
        return user
    user = User(
        email=email,
        role=role,
        full_name=full_name,
        password_hash=hash_password(password),
    )
    db.add(user)
    db.flush()
    return user


def _seed_schools(db) -> dict[str, School]:
    """The school list comes from the imported (dirty) CSV, not from hard-coded rows."""
    report = parse_schools_csv((DATA_DIR / "schools.csv").read_text(encoding="utf-8-sig"))
    summary = apply_import(db, report)
    print(
        f"  import: {summary['imported']} rows, "
        f"{summary['created_schools']} new schools, "
        f"{len(summary['rejected'])} rejected lines"
    )
    return {school.name: school for school in db.scalars(select(School))}


def _seed_students(db, schools: dict[str, School]) -> None:
    for (
        full_name,
        email,
        school_name,
        specialty_name,
        level,
        city,
        headline,
        skills,
        github,
    ) in STUDENTS:
        user = _get_or_create_user(db, email, "student", full_name, STUDENT_PASSWORD)
        if user.student is not None:
            continue

        school = schools[school_name]
        specialty = db.scalar(
            select(Specialty).where(
                Specialty.school_id == school.id, Specialty.name == specialty_name
            )
        )
        profile = StudentProfile(
            user_id=user.id,
            headline=headline,
            summary=f"Étudiant en {specialty_name} à {school_name}.",
            school_id=school.id,
            specialty_id=specialty.id if specialty else None,
            level=level,
            city=city,
            github_username=github,
        )
        profile.educations = [
            Education(school=school_name, degree=specialty_name, start_year=2022, end_year=2026)
        ]
        profile.experiences = [
            Experience(
                title="Projet académique",
                company="Université",
                start_date="2025-02",
                end_date="2025-06",
                description="Application web réalisée en équipe de trois.",
            )
        ]
        user.student = profile
        db.flush()

        for canonical in normalize_all(skills):
            skill = db.scalar(select(Skill).where(Skill.canonical == canonical))
            if skill is None:
                skill = Skill(canonical=canonical)
                db.add(skill)
                db.flush()
            db.add(StudentSkill(student_id=profile.user_id, skill_id=skill.id))
    db.flush()


def _seed_companies(db) -> dict[str, Company]:
    companies: dict[str, Company] = {}
    for name, email, sector, city, description, website in COMPANIES:
        user = _get_or_create_user(db, email, "company", name, COMPANY_PASSWORD)
        if user.company is None:
            user.company = Company(
                user_id=user.id,
                name=name,
                sector=sector,
                city=city,
                description=description,
                website=website,
            )
            db.flush()
        companies[name] = user.company
    return companies


def _seed_offers(db, companies: dict[str, Company], schools: dict[str, School]) -> dict[str, Offer]:
    offers: dict[str, Offer] = {}
    for company_name, title, city, months, skills, school_names, description in OFFERS:
        company = companies[company_name]
        offer = db.scalar(
            select(Offer).where(Offer.company_id == company.user_id, Offer.title == title)
        )
        if offer is None:
            offer = Offer(
                company_id=company.user_id,
                title=title,
                description=description,
                city=city,
                duration_months=months,
                required_skills=normalize_all(skills),
            )
            db.add(offer)
            db.flush()
        offer.target_schools = [schools[name] for name in school_names]
        offers[title] = offer
    db.flush()
    return offers


def _seed_applications(db, offers: dict[str, Offer]) -> None:
    for email, offer_title, status, message in APPLICATIONS:
        student = db.scalar(select(User).where(User.email == email))
        offer = offers[offer_title]
        existing = db.scalar(
            select(Application).where(
                Application.offer_id == offer.id, Application.student_id == student.id
            )
        )
        if existing is not None:
            continue

        application = Application(
            offer_id=offer.id,
            student_id=student.id,
            status=status,
            cover_message=message,
        )
        application.events = [
            ApplicationEvent(
                from_status="",
                to_status=RECEIVED,
                actor_id=student.id,
            )
        ]
        if status != RECEIVED:
            application.events.append(
                ApplicationEvent(from_status=RECEIVED, to_status=status, actor_id=offer.company_id)
            )
        db.add(application)
    db.flush()


def main() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        schools = _seed_schools(db)
        _seed_students(db, schools)
        companies = _seed_companies(db)
        offers = _seed_offers(db, companies, schools)
        _seed_applications(db, offers)
        db.commit()

    print("Demo data ready.")
    print(f"  student: amine@stagetrack.dz / {STUDENT_PASSWORD}")
    print(f"  student: nadia@stagetrack.dz / {STUDENT_PASSWORD}")
    print(f"  company: company@stagetrack.dz / {COMPANY_PASSWORD}")


if __name__ == "__main__":
    main()
