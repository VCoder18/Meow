import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { ApiError } from "../api";
import { useAuth } from "../auth";
import { homeFor } from "../Shell";
import type { Role } from "../types";
import { BrandMark, Button, ErrorBanner, Field, Input, cn } from "../ui";

const ROLES: { value: Role; label: string; description: string; code: string }[] = [
  {
    value: "student",
    label: "Étudiant",
    description: "Je cherche un stage ou un PFE et je veux un CV structuré.",
    code: "01",
  },
  {
    value: "company",
    label: "Entreprise",
    description: "Je publie des offres et je suis les candidatures dans un pipeline.",
    code: "02",
  },
];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState<Role>("student");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await register({ email, password, full_name: fullName, role });
      navigate(homeFor(user.role), { replace: true });
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : "Inscription impossible");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BrandMark />
          <Link className="link-quiet" to="/login">
            Déjà inscrit ? Se connecter
          </Link>
        </div>

        <div className="mt-10">
          <p className="eyebrow">Ouverture de dossier</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">
            Créer un compte
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-500">
            Choisissez votre rôle d'abord : il détermine ce que vous voyez et ce que vous pouvez
            faire. Il ne peut pas être changé ensuite.
          </p>
        </div>

        <form onSubmit={submit} className="mt-7 space-y-5">
          {error && <ErrorBanner message={error} onClose={() => setError("")} />}

          <fieldset>
            <legend className="label-xs mb-2">Rôle du compte</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {ROLES.map((option) => {
                const active = role === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setRole(option.value)}
                    aria-pressed={active}
                    className={cn(
                      "group relative rounded-card border p-4 text-left transition",
                      active
                        ? "border-brand-600 bg-brand-50 shadow-card"
                        : "border-ink-200 bg-white hover:border-ink-300",
                    )}
                  >
                    <span className="flex items-center justify-between">
                      <span
                        className={cn(
                          "font-mono text-2xs tracking-label",
                          active ? "text-brand-600" : "text-ink-400",
                        )}
                      >
                        {option.code}
                      </span>
                      <span
                        className={cn(
                          "grid h-4 w-4 place-items-center rounded-full border text-[9px]",
                          active
                            ? "border-brand-600 bg-brand-700 text-paper-50"
                            : "border-ink-300 text-transparent",
                        )}
                        aria-hidden="true"
                      >
                        ✓
                      </span>
                    </span>
                    <span className="mt-2 block font-display text-base font-semibold text-ink-950">
                      {option.label}
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-ink-500">
                      {option.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="card space-y-4 p-5">
            <Field
              label={role === "student" ? "Nom complet" : "Nom de l'entreprise"}
              hint={
                role === "student"
                  ? "Tel qu'il apparaîtra sur votre CV."
                  : "Tel qu'il apparaîtra sur vos offres."
              }
            >
              <Input
                required
                minLength={2}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder={role === "student" ? "Amina Cherif" : "Atlas Telecom"}
              />
            </Field>

            <Field label="Email">
              <Input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="vous@exemple.dz"
              />
            </Field>

            <Field label="Mot de passe" hint="8 caractères minimum.">
              <Input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </Field>

            <Button type="submit" className="w-full" loading={loading}>
              Créer mon compte
            </Button>
          </div>
        </form>

        <p className="mt-6 font-mono text-[10px] uppercase tracking-label text-ink-400">
          Projet GL 2026 · Les données restent sur ce déploiement
        </p>
      </div>
    </div>
  );
}
