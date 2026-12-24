import type {
  Application,
  ApplicationStatus,
  Company,
  GithubUser,
  Offer,
  OfferInput,
  OfferListItem,
  RegisterInput,
  School,
  Specialty,
  StudentProfile,
  StudentProfileInput,
  TokenResponse,
  User,
} from "./types";

const BASE_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:8000").replace(/\/$/, "");
const TOKEN_KEY = "stagetrack_token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type NetworkListener = (activeRequests: number) => void;
const networkListeners = new Set<NetworkListener>();
let activeRequests = 0;

function notify(delta: number) {
  activeRequests += delta;
  networkListeners.forEach((listener) => listener(activeRequests));
}

export function subscribeToNetwork(listener: NetworkListener) {
  networkListeners.add(listener);
  listener(activeRequests);
  return () => {
    networkListeners.delete(listener);
  };
}

function messageFrom(body: unknown, status: number): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail.map((item) => (item as { msg?: string }).msg ?? "Champ invalide").join(", ");
  }
  if (status === 401) return "Session expirée, reconnectez-vous";
  if (status === 403) return "Vous n'avez pas les droits pour cette action";
  if (status === 404) return "Ressource introuvable";
  return "Une erreur est survenue";
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenStore.get();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  notify(1);
  try {
    let response: Response;
    try {
      response = await fetch(`${BASE_URL}${path}`, { ...init, headers });
    } catch {
      throw new ApiError(
        0,
        "Serveur injoignable. L'hébergement gratuit peut mettre ~30 s à se réveiller, réessayez.",
      );
    }

    if (response.status === 204) return undefined as T;

    const body = await response.json().catch(() => null);
    if (!response.ok) throw new ApiError(response.status, messageFrom(body, response.status));
    return body as T;
  } finally {
    notify(-1);
  }
}

function body<T>(payload: T): RequestInit {
  return { method: "POST", body: JSON.stringify(payload) };
}

function put<T>(payload: T): RequestInit {
  return { method: "PUT", body: JSON.stringify(payload) };
}

export const api = {
  register: (input: RegisterInput) => request<TokenResponse>("/api/auth/register", body(input)),
  login: (email: string, password: string) =>
    request<TokenResponse>("/api/auth/login", body({ email, password })),
  me: () => request<User>("/api/auth/me"),

  studentProfile: () => request<StudentProfile>("/api/students/me"),
  saveStudentProfile: (input: StudentProfileInput) =>
    request<StudentProfile>("/api/students/me", put(input)),
  githubProfile: () => request<GithubUser>("/api/students/me/github"),

  companyProfile: () => request<Company>("/api/companies/me"),
  saveCompanyProfile: (input: Omit<Company, "user_id">) =>
    request<Company>("/api/companies/me", put(input)),

  schools: () => request<School[]>("/api/meta/schools"),
  specialties: (schoolId?: number | null) =>
    request<Specialty[]>(`/api/meta/specialties${schoolId ? `?school_id=${schoolId}` : ""}`),
  skills: () => request<string[]>("/api/meta/skills"),

  offers: (filters: { q?: string; city?: string } = {}) => {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.city) params.set("city", filters.city);
    const query = params.toString();
    return request<OfferListItem[]>(`/api/offers${query ? `?${query}` : ""}`);
  },
  offer: (id: number) => request<Offer>(`/api/offers/${id}`),
  createOffer: (input: OfferInput) => request<Offer>("/api/offers", body(input)),
  updateOffer: (id: number, input: OfferInput) => request<Offer>(`/api/offers/${id}`, put(input)),
  deactivateOffer: (id: number) => request<void>(`/api/offers/${id}`, { method: "DELETE" }),
  offerApplications: (id: number) => request<Application[]>(`/api/offers/${id}/applications`),

  apply: (offerId: number, coverMessage: string) =>
    request<Application>(
      `/api/offers/${offerId}/applications`,
      body({ cover_message: coverMessage }),
    ),
  myApplications: () => request<Application[]>("/api/applications/me"),
  application: (id: number) => request<Application>(`/api/applications/${id}`),
  changeStatus: (id: number, status: ApplicationStatus) =>
    request<Application>(`/api/applications/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
};
