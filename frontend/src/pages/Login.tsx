import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { ApiError } from "../api";
import { useAuth } from "../auth";
import { homeFor } from "../Shell";
import { BrandMark, Button, ErrorBanner, Field, Icon, Input, ScoreDial, StageTrack } from "../ui";

const DEMO = [
  { role: "Étudiant", email: "amine@stagetrack.dz", password: "Student123!" },
  { role: "Entreprise", email: "company@stagetrack.dz", password: "Company123!" },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(homeFor(user.role), { replace: true });
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : "Connexion impossible");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(account: (typeof DEMO)[number]) {
    setEmail(account.email);
    setPassword(account.password);
    setError("");
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Editorial panel: what this portal is, in one look. */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-brand-950 p-10 text-paper-50 lg:flex lg:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(244,241,233,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(244,241,233,0.5) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            maskImage: "radial-gradient(circle at 30% 20%, black, transparent 78%)",
            WebkitMaskImage: "radial-gradient(circle at 30% 20%, black, transparent 78%)",
          }}
        />

        <BrandMark tone="dark" />

        <div className="relative max-w-lg">
          <p className="font-mono text-2xs uppercase tracking-label text-sand-300">
            Registre national des stages
          </p>
          <h1 className="mt-5 font-display text-[2.65rem] font-semibold leading-[1.08] tracking-tight">
            Le stage qui vous correspond,
            <span className="block text-sand-300">classé, ciblé, suivi.</span>
          </h1>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-brand-100/80">
            Les entreprises publient leurs offres et les réservent aux écoles partenaires. Les
            étudiants postulent avec un CV structuré. Chaque candidature avance dans un pipeline
            explicite.
          </p>

          <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-brand-800 pt-6">
            {[
              ["CV", "structuré"],
              ["Score", "de correspondance"],
              ["Suivi", "par étapes"],
            ].map(([head, sub]) => (
              <div key={head}>
                <dt className="font-display text-xl font-semibold text-paper-50">{head}</dt>
                <dd className="mt-1 font-mono text-[10px] uppercase tracking-label text-brand-300/70">
                  {sub}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* A record laid on the desk: the product's own output, not a screenshot. */}
        <div className="relative mt-10 w-full max-w-md -rotate-[1.2deg] rounded-card bg-paper-50 p-4 shadow-raise">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="ref-code">OFF-003 · 07 déc.</p>
              <p className="mt-1 truncate font-display text-base font-semibold text-ink-950">
                Stage Backend Python
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-500">
                <Icon name="building" size={12} className="text-ink-400" />
                Yassir Tech · Alger · 6 mois
              </p>
            </div>
            <ScoreDial value={78} size={58} showLabel={false} />
          </div>
          <div className="mt-3 border-t border-ink-200 pt-3">
            <StageTrack status="INTERVIEW" />
          </div>
          <p className="mt-2 text-right font-mono text-[10px] uppercase tracking-label text-ink-300">
            Spécimen
          </p>
        </div>

        <p className="relative font-mono text-[10px] uppercase tracking-label text-brand-400/60">
          Projet GL 2026 · Alger
        </p>
      </section>

      {/* Form panel */}
      <section className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:px-14">
        <div className="mx-auto w-full max-w-sm">
          <div className="lg:hidden">
            <BrandMark />
          </div>

          <p className="eyebrow mt-8 lg:mt-0">Accès au dossier</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink-950">
            Connexion
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-500">
            Entrez vos identifiants. Le rôle de votre compte détermine l'espace ouvert.
          </p>

          <form className="mt-7 space-y-4" onSubmit={submit}>
            {error && <ErrorBanner message={error} onClose={() => setError("")} />}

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

            <Field label="Mot de passe">
              <Input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
              />
            </Field>

            <Button type="submit" className="w-full" loading={loading}>
              Ouvrir mon dossier
            </Button>
          </form>

          <p className="mt-5 text-sm text-ink-500">
            Pas encore de compte ?{" "}
            <Link className="link-quiet" to="/register">
              Créer un compte
            </Link>
          </p>

          <div className="mt-9 border-t border-ink-200 pt-5">
            <p className="label-xs">Comptes de démonstration</p>
            <div className="mt-2 space-y-1.5">
              {DEMO.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => fillDemo(account)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg border border-ink-200 bg-white/70 px-3 py-2 text-left transition hover:border-brand-300 hover:bg-white"
                >
                  <span>
                    <span className="block font-mono text-2xs uppercase tracking-label text-ink-400">
                      {account.role}
                    </span>
                    <span className="block text-xs text-ink-700">{account.email}</span>
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-label text-brand-600">
                    Remplir
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
