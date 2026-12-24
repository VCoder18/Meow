export type Role = "student" | "company";

export type ApplicationStatus = "RECEIVED" | "UNDER_REVIEW" | "INTERVIEW" | "ACCEPTED" | "REJECTED";

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: Role;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface RegisterInput {
  email: string;
  password: string;
  full_name: string;
  role: Role;
}

export interface School {
  id: number;
  name: string;
  city: string;
}

export interface Specialty {
  id: number;
  name: string;
  school_id: number | null;
}

export interface Education {
  id?: number;
  school: string;
  degree: string;
  start_year: number | null;
  end_year: number | null;
}

export interface Experience {
  id?: number;
  title: string;
  company: string;
  start_date: string;
  end_date: string;
  description: string;
}

export interface StudentProfile {
  full_name: string;
  email: string;
  headline: string;
  summary: string;
  school_id: number | null;
  school_name: string;
  specialty_id: number | null;
  specialty_name: string;
  level: string;
  city: string;
  github_username: string;
  skills: string[];
  educations: Education[];
  experiences: Experience[];
}

export interface StudentProfileInput {
  headline: string;
  summary: string;
  school_id: number | null;
  specialty_id: number | null;
  level: string;
  city: string;
  github_username: string;
  skills: string[];
  educations: Education[];
  experiences: Experience[];
}

export interface GithubUser {
  source: string;
  login: string;
  name: string;
  bio: string;
  avatar_url: string;
  public_repos: number;
  followers: number;
  languages: string[];
  top_repos: { name: string; url: string; stars: number; language: string }[];
}

export interface Company {
  user_id: number;
  name: string;
  sector: string;
  description: string;
  city: string;
  website: string;
  logo_url: string;
}

export interface CompanyCard {
  name: string;
  sector: string;
  city: string;
  website: string;
  logo_url: string;
}

export interface Match {
  score: number;
  matched: string[];
  missing: string[];
}

export interface OfferListItem {
  id: number;
  title: string;
  city: string;
  duration_months: number;
  required_skills: string[];
  is_active: boolean;
  created_at: string;
  company: CompanyCard;
  match_score: number | null;
  school_eligible: boolean;
  already_applied: boolean;
  applications_count: number | null;
}

export interface Offer extends OfferListItem {
  description: string;
  schools: School[];
  match: Match | null;
}

export interface OfferInput {
  title: string;
  description: string;
  city: string;
  duration_months: number;
  required_skills: string[];
  school_ids: number[];
}

export interface StudentCard {
  full_name: string;
  email: string;
  headline: string;
  school_name: string;
  specialty_name: string;
  level: string;
  city: string;
  github_username: string;
  skills: string[];
}

export interface ApplicationEvent {
  from_status: string;
  to_status: string;
  created_at: string;
}

export interface Application {
  id: number;
  status: ApplicationStatus;
  cover_message: string;
  created_at: string;
  updated_at: string;
  offer_id: number;
  offer_title: string;
  company_name: string;
  match: Match | null;
  student: StudentCard | null;
  events: ApplicationEvent[];
  allowed_next: ApplicationStatus[];
}
