from datetime import UTC, datetime

from sqlalchemy import (
    JSON,
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Table,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import DeclarativeBase, relationship

ROLE_STUDENT = "student"
ROLE_COMPANY = "company"


def utcnow() -> datetime:
    return datetime.now(UTC)


class Base(DeclarativeBase):
    pass


offer_schools = Table(
    "offer_schools",
    Base.metadata,
    Column("offer_id", ForeignKey("offers.id", ondelete="CASCADE"), primary_key=True),
    Column("school_id", ForeignKey("schools.id", ondelete="CASCADE"), primary_key=True),
)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, index=True)
    full_name = Column(String(120), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    student = relationship(
        "StudentProfile", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    company = relationship(
        "Company", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )


class School(Base):
    __tablename__ = "schools"

    id = Column(Integer, primary_key=True)
    name = Column(String(160), unique=True, nullable=False, index=True)
    city = Column(String(80), nullable=False, default="")


class Specialty(Base):
    __tablename__ = "specialties"

    id = Column(Integer, primary_key=True)
    school_id = Column(ForeignKey("schools.id", ondelete="CASCADE"), index=True)
    name = Column(String(160), nullable=False, index=True)

    __table_args__ = (UniqueConstraint("school_id", "name", name="uq_specialty_per_school"),)


class Skill(Base):
    __tablename__ = "skills"

    id = Column(Integer, primary_key=True)
    canonical = Column(String(80), unique=True, nullable=False, index=True)


class StudentProfile(Base):
    __tablename__ = "student_profiles"

    user_id = Column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    headline = Column(String(160), nullable=False, default="")
    summary = Column(Text, nullable=False, default="")
    school_id = Column(ForeignKey("schools.id"), index=True)
    specialty_id = Column(ForeignKey("specialties.id"), index=True)
    level = Column(String(40), nullable=False, default="")
    city = Column(String(80), nullable=False, default="")
    github_username = Column(String(80), nullable=False, default="")

    user = relationship("User", back_populates="student")
    school = relationship("School")
    specialty = relationship("Specialty")
    educations = relationship(
        "Education", back_populates="student", cascade="all, delete-orphan", order_by="Education.id"
    )
    experiences = relationship(
        "Experience",
        back_populates="student",
        cascade="all, delete-orphan",
        order_by="Experience.id",
    )
    skills = relationship("StudentSkill", back_populates="student", cascade="all, delete-orphan")
    applications = relationship("Application", back_populates="student")


class Education(Base):
    __tablename__ = "educations"

    id = Column(Integer, primary_key=True)
    student_id = Column(ForeignKey("student_profiles.user_id", ondelete="CASCADE"), index=True)
    school = Column(String(160), nullable=False)
    degree = Column(String(120), nullable=False, default="")
    start_year = Column(Integer)
    end_year = Column(Integer)

    student = relationship("StudentProfile", back_populates="educations")


class Experience(Base):
    __tablename__ = "experiences"

    id = Column(Integer, primary_key=True)
    student_id = Column(ForeignKey("student_profiles.user_id", ondelete="CASCADE"), index=True)
    title = Column(String(120), nullable=False)
    company = Column(String(120), nullable=False, default="")
    start_date = Column(String(20), nullable=False, default="")
    end_date = Column(String(20), nullable=False, default="")
    description = Column(Text, nullable=False, default="")

    student = relationship("StudentProfile", back_populates="experiences")


class StudentSkill(Base):
    __tablename__ = "student_skills"

    student_id = Column(
        ForeignKey("student_profiles.user_id", ondelete="CASCADE"), primary_key=True
    )
    skill_id = Column(ForeignKey("skills.id", ondelete="CASCADE"), primary_key=True)

    student = relationship("StudentProfile", back_populates="skills")
    skill = relationship("Skill")


class Company(Base):
    __tablename__ = "companies"

    user_id = Column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    name = Column(String(160), nullable=False, index=True)
    sector = Column(String(80), nullable=False, default="")
    description = Column(Text, nullable=False, default="")
    city = Column(String(80), nullable=False, default="")
    website = Column(String(200), nullable=False, default="")
    logo_url = Column(String(300), nullable=False, default="")

    user = relationship("User", back_populates="company")
    offers = relationship("Offer", back_populates="company", cascade="all, delete-orphan")


class Offer(Base):
    __tablename__ = "offers"

    id = Column(Integer, primary_key=True)
    company_id = Column(ForeignKey("companies.user_id", ondelete="CASCADE"), index=True)
    title = Column(String(160), nullable=False)
    description = Column(Text, nullable=False, default="")
    city = Column(String(80), nullable=False, default="")
    duration_months = Column(Integer, nullable=False, default=3)
    required_skills = Column(JSON, nullable=False, default=list)
    is_active = Column(Boolean, nullable=False, default=True, index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    company = relationship("Company", back_populates="offers")
    target_schools = relationship("School", secondary=offer_schools, lazy="selectin")
    applications = relationship("Application", back_populates="offer", cascade="all, delete-orphan")


class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True)
    offer_id = Column(ForeignKey("offers.id", ondelete="CASCADE"), index=True)
    student_id = Column(ForeignKey("student_profiles.user_id", ondelete="CASCADE"), index=True)
    status = Column(String(20), nullable=False, default="RECEIVED", index=True)
    cover_message = Column(Text, nullable=False, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    offer = relationship("Offer", back_populates="applications")
    student = relationship("StudentProfile", back_populates="applications")
    events = relationship(
        "ApplicationEvent",
        back_populates="application",
        cascade="all, delete-orphan",
        order_by="ApplicationEvent.id",
    )

    __table_args__ = (UniqueConstraint("offer_id", "student_id", name="uq_one_application"),)


class ApplicationEvent(Base):
    __tablename__ = "application_events"

    id = Column(Integer, primary_key=True)
    application_id = Column(ForeignKey("applications.id", ondelete="CASCADE"), index=True)
    from_status = Column(String(20), nullable=False, default="")
    to_status = Column(String(20), nullable=False)
    actor_id = Column(ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    application = relationship("Application", back_populates="events")


class GithubCache(Base):
    __tablename__ = "github_cache"

    username = Column(String(80), primary_key=True)
    payload = Column(JSON, nullable=False)
    fetched_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
