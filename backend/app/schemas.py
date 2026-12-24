from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

Role = Literal["student", "company"]


# ---------------------------------------------------------------- auth


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=2, max_length=120)
    role: Role


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    role: str

    model_config = ConfigDict(from_attributes=True)


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------------------------------------------------------------- student profile


class EducationIn(BaseModel):
    school: str = Field(min_length=1, max_length=160)
    degree: str = Field(default="", max_length=120)
    start_year: int | None = Field(default=None, ge=1950, le=2100)
    end_year: int | None = Field(default=None, ge=1950, le=2100)


class EducationOut(EducationIn):
    id: int

    model_config = ConfigDict(from_attributes=True)


class ExperienceIn(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    company: str = Field(default="", max_length=120)
    start_date: str = Field(default="", max_length=20)
    end_date: str = Field(default="", max_length=20)
    description: str = Field(default="", max_length=2000)


class ExperienceOut(ExperienceIn):
    id: int

    model_config = ConfigDict(from_attributes=True)


class GithubUserOut(BaseModel):
    source: str
    login: str = ""
    name: str = ""
    bio: str = ""
    avatar_url: str = ""
    public_repos: int = 0
    followers: int = 0
    languages: list[str] = Field(default_factory=list)
    top_repos: list[dict] = Field(default_factory=list)
    fetched_at: datetime | None = None


class StudentProfileIn(BaseModel):
    headline: str = Field(default="", max_length=160)
    summary: str = Field(default="", max_length=4000)
    school_id: int | None = None
    specialty_id: int | None = None
    level: str = Field(default="", max_length=40)
    city: str = Field(default="", max_length=80)
    github_username: str = Field(default="", max_length=39)
    skills: list[str] = Field(default_factory=list, max_length=40)
    educations: list[EducationIn] = Field(default_factory=list, max_length=10)
    experiences: list[ExperienceIn] = Field(default_factory=list, max_length=10)

    @field_validator("github_username")
    @classmethod
    def clean_username(cls, value: str) -> str:
        value = value.strip()
        if value and not all(c.isalnum() or c == "-" for c in value):
            raise ValueError("GitHub username may only contain letters, digits and dashes")
        return value


class StudentProfileOut(BaseModel):
    full_name: str
    email: str
    headline: str
    summary: str
    school_id: int | None
    school_name: str
    specialty_id: int | None
    specialty_name: str
    level: str
    city: str
    github_username: str
    skills: list[str]
    educations: list[EducationOut]
    experiences: list[ExperienceOut]

    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------- company


class CompanyIn(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    sector: str = Field(default="", max_length=80)
    description: str = Field(default="", max_length=4000)
    city: str = Field(default="", max_length=80)
    website: str = Field(default="", max_length=200)
    logo_url: str = Field(default="", max_length=300)


class CompanyOut(CompanyIn):
    user_id: int

    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------- offers


class OfferIn(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    description: str = Field(default="", max_length=8000)
    city: str = Field(default="", max_length=80)
    duration_months: int = Field(default=3, ge=1, le=24)
    required_skills: list[str] = Field(default_factory=list, max_length=20)
    school_ids: list[int] = Field(default_factory=list, max_length=50)


class SchoolOut(BaseModel):
    id: int
    name: str
    city: str

    model_config = ConfigDict(from_attributes=True)


class SpecialtyOut(BaseModel):
    id: int
    name: str
    school_id: int | None

    model_config = ConfigDict(from_attributes=True)


class CompanyCard(BaseModel):
    name: str
    sector: str
    city: str
    website: str
    logo_url: str


class MatchOut(BaseModel):
    score: int
    matched: list[str]
    missing: list[str]


class OfferListItem(BaseModel):
    id: int
    title: str
    city: str
    duration_months: int
    required_skills: list[str]
    is_active: bool
    created_at: datetime
    company: CompanyCard
    match_score: int | None = None
    school_eligible: bool = True
    already_applied: bool = False
    applications_count: int | None = None


class OfferOut(OfferListItem):
    description: str
    schools: list[SchoolOut] = Field(default_factory=list)
    match: MatchOut | None = None


# ---------------------------------------------------------------- applications


class ApplicationIn(BaseModel):
    cover_message: str = Field(default="", max_length=2000)


class StatusIn(BaseModel):
    status: str
    note: str = Field(default="", max_length=500)


class EventOut(BaseModel):
    from_status: str
    to_status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StudentCard(BaseModel):
    full_name: str
    email: str
    headline: str
    school_name: str
    specialty_name: str
    level: str
    city: str
    github_username: str
    skills: list[str]


class ApplicationOut(BaseModel):
    id: int
    status: str
    cover_message: str
    created_at: datetime
    updated_at: datetime
    offer_id: int
    offer_title: str
    company_name: str
    match: MatchOut | None = None
    student: StudentCard | None = None
    events: list[EventOut] = Field(default_factory=list)
    allowed_next: list[str] = Field(default_factory=list)


class ImportReportOut(BaseModel):
    imported: int
    created_schools: int = 0
    created_specialties: int = 0
    skipped_existing: int = 0
    rejected: list[dict] = Field(default_factory=list)
