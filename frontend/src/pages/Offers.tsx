import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { api, ApiError } from "../api";
import type { OfferListItem } from "../types";
import {
  Badge,
  Button,
  EmptyState,
  ErrorBanner,
  Icon,
  Input,
  PageHeader,
  ScoreDial,
  SkillTag,
  Spinner,
  StatTile,
} from "../ui";

function shortDate(value: string) {
  return new Date(value).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
}

function isRecent(value: string) {
  const days = (Date.now() - new Date(value).getTime()) / 86_400_000;
  return days >= 0 && days <= 7;
}

export default function OffersPage() {
  const [offers, setOffers] = useState<OfferListItem[]>([]);
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const list = await api.offers({
          q: query.trim() || undefined,
          city: city.trim() || undefined,
        });
        if (!cancelled) setOffers(list);
      } catch (failure) {
        if (!cancelled) {
          setError(failure instanceof ApiError ? failure.message : "Chargement impossible");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    const timer = setTimeout(load, query || city ? 300 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, city]);

  const totals = useMemo(() => {
    const eligible = offers.filter((offer) => offer.school_eligible).length;
    const strong = offers.filter((offer) => (offer.match_score ?? 0) >= 75).length;
    const applied = offers.filter((offer) => offer.already_applied).length;
    return { eligible, strong, applied };
  }, [offers]);

  const filtered = Boolean(query.trim() || city.trim());

  return (
    <div>
      <PageHeader
        eyebrow="Catalogue · Étudiant"
        title="Offres de stage"
        subtitle="Durée, compétences demandées et votre correspondance calculée sur votre CV."
        actions={
          <Link to="/profile">
            <Button variant="secondary">Compléter mon CV</Button>
          </Link>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Offres" value={offers.length} hint="visibles pour vous" />
        <StatTile
          label="Éligibles"
          value={totals.eligible}
          hint="ouvertes à votre école"
          tone="brand"
        />
        <StatTile label="Fortes correspondances" value={totals.strong} hint="score ≥ 75 %" />
        <StatTile label="Candidatures" value={totals.applied} hint="déjà envoyées" />
      </div>

      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} onClose={() => setError("")} />
        </div>
      )}

      <div className="mb-5 flex flex-col gap-3 rounded-card border border-ink-200 bg-white/80 p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="label-xs mb-1.5 block" htmlFor="offer-search">
            Recherche
          </label>
          <div className="relative">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"
            />
            <Input
              id="offer-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Titre du stage : React, data, DevOps…"
              className="pl-9"
            />
          </div>
        </div>
        <div className="sm:w-60">
          <label className="label-xs mb-1.5 block" htmlFor="offer-city">
            Ville
          </label>
          <div className="relative">
            <Icon
              name="pin"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"
            />
            <Input
              id="offer-city"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              placeholder="Alger, Oran…"
              className="pl-9"
            />
          </div>
        </div>
        {filtered && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setQuery("");
              setCity("");
            }}
          >
            Effacer
          </Button>
        )}
      </div>

      {loading && (
        <div className="flex items-center gap-3 py-10 font-mono text-2xs uppercase tracking-label text-ink-400">
          <Spinner /> Chargement des offres
        </div>
      )}

      {!loading && offers.length === 0 && (
        <EmptyState
          title={filtered ? "Aucune offre ne correspond" : "Aucune offre publiée"}
          description={
            filtered
              ? "Élargissez la recherche : videz la ville ou raccourcissez le titre."
              : "Les entreprises publient de nouvelles offres régulièrement. Revenez un peu plus tard."
          }
        />
      )}

      <div className="space-y-3">
        {offers.map((offer) => {
          const score = offer.match_score;
          const spine =
            offer.already_applied
              ? "bg-brand-700"
              : score !== null && score >= 75
                ? "bg-sand-400"
                : offer.school_eligible
                  ? "bg-brand-300"
                  : "bg-ink-200";

          return (
            <Link
              key={offer.id}
              to={`/offers/${offer.id}`}
              className="group relative block overflow-hidden rounded-card border border-ink-200 bg-white shadow-card transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-raise"
            >
              {/* Filed tab: one colour rule per record, carried down the left edge. */}
              <span
                aria-hidden="true"
                className={`absolute inset-y-0 left-0 w-[3px] ${spine}`}
              />
              <div className="flex flex-col gap-4 p-5 pl-6 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="ref-code">
                      OFF-{String(offer.id).padStart(3, "0")} · {shortDate(offer.created_at)}
                    </span>
                    {offer.already_applied && <Badge tone="success">Candidature envoyée</Badge>}
                    {!offer.school_eligible && <Badge tone="warning">Autres écoles</Badge>}
                    {offer.school_eligible && (offer.match_score ?? 0) >= 75 && (
                      <Badge tone="sand">Forte correspondance</Badge>
                    )}
                  </div>

                  <h2 className="mt-2 font-display text-lg font-semibold leading-snug text-ink-950 group-hover:text-brand-700">
                    {offer.title}
                  </h2>

                  <p className="mt-1 text-sm text-ink-500">
                    <span className="font-medium text-ink-700">{offer.company.name}</span>
                    {offer.company.sector ? ` · ${offer.company.sector}` : ""}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-2xs uppercase tracking-label text-ink-400">
                    {offer.city && (
                      <span className="inline-flex items-center gap-1">
                        <Icon name="pin" size={12} />
                        {offer.city}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Icon name="clock" size={12} />
                      {offer.duration_months} mois
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Icon name="layers" size={12} />
                      {offer.required_skills.length} compétences
                    </span>
                    {isRecent(offer.created_at) && (
                      <span className="text-brand-700">récent</span>
                    )}
                  </div>

                  {offer.required_skills.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {offer.required_skills.slice(0, 6).map((skill) => (
                        <SkillTag key={skill}>{skill}</SkillTag>
                      ))}
                      {offer.required_skills.length > 6 && (
                        <span className="font-mono text-2xs uppercase tracking-label text-ink-400">
                          +{offer.required_skills.length - 6}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex w-full shrink-0 items-center gap-4 border-t border-ink-100 pt-3 sm:w-40 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                  {score !== null ? (
                    <ScoreDial value={score} size={66} />
                  ) : (
                    <p className="font-mono text-2xs uppercase leading-relaxed tracking-label text-ink-400">
                      Complétez vos compétences pour obtenir un score
                    </p>
                  )}
                  <span className="ml-auto inline-flex items-center gap-1 font-mono text-2xs uppercase tracking-label text-brand-700 sm:ml-0">
                    Ouvrir
                    <Icon
                      name="arrow-right"
                      size={12}
                      className="transition group-hover:translate-x-0.5"
                    />
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
