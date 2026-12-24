import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { api, ApiError } from "../api";
import type { OfferListItem } from "../types";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Icon,
  PageHeader,
  SkillTag,
  Spinner,
  StatTile,
} from "../ui";

export default function CompanyDashboardPage() {
  const [offers, setOffers] = useState<OfferListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  async function load() {
    setLoading(true);
    try {
      setOffers(await api.offers());
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : "Chargement impossible");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    api
      .offers()
      .then((list) => {
        if (!cancelled) setOffers(list);
      })
      .catch((failure) => {
        if (!cancelled) {
          setError(failure instanceof ApiError ? failure.message : "Chargement impossible");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function deactivate(id: number) {
    setBusyId(id);
    setError("");
    try {
      await api.deactivateOffer(id);
      await load();
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : "Action impossible");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 py-16 font-mono text-2xs uppercase tracking-label text-ink-400">
        <Spinner /> Chargement du tableau de bord
      </div>
    );
  }

  const totalApplications = offers.reduce((sum, offer) => sum + (offer.applications_count ?? 0), 0);
  const activeOffers = offers.filter((offer) => offer.is_active).length;
  const average = offers.length ? Math.round(totalApplications / offers.length) : 0;

  return (
    <div>
      <PageHeader
        eyebrow="Espace entreprise"
        title="Tableau de bord"
        subtitle="Vos offres, le volume de candidatures reçues et l'accès direct au pipeline de chaque offre."
        actions={
          <Link to="/company/offers/new">
            <Button>Publier une offre</Button>
          </Link>
        }
      />

      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} onClose={() => setError("")} />
        </div>
      )}

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Offres" value={offers.length} hint={`${activeOffers} active(s)`} />
        <StatTile
          label="Candidatures"
          value={totalApplications}
          hint="toutes offres confondues"
          tone="brand"
        />
        <StatTile label="Moyenne" value={average} hint="candidatures par offre" />
        <StatTile
          label="Clôturées"
          value={offers.length - activeOffers}
          hint="archivées, consultables"
        />
      </div>

      {offers.length === 0 ? (
        <EmptyState
          title="Aucune offre publiée"
          description="Publiez votre première offre : les étudiants des écoles ciblées la verront immédiatement dans leur catalogue."
          action={
            <Link to="/company/offers/new">
              <Button>Créer une offre</Button>
            </Link>
          }
        />
      ) : (
        <ul className="space-y-3">
          {offers.map((offer) => (
            <li key={offer.id}>
              <Card className="p-0" accent={offer.is_active ? "brand" : undefined}>
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="ref-code">
                        OFF-{String(offer.id).padStart(3, "0")} ·{" "}
                        {new Date(offer.created_at).toLocaleDateString("fr-FR")}
                      </span>
                      <Badge tone={offer.is_active ? "success" : "neutral"}>
                        {offer.is_active ? "Active" : "Clôturée"}
                      </Badge>
                    </div>

                    <h2 className="mt-1.5 font-display text-lg font-semibold leading-snug text-ink-950">
                      {offer.title}
                    </h2>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-2xs uppercase tracking-label text-ink-400">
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
                      {offer.company.sector && (
                        <span className="inline-flex items-center gap-1">
                          <Icon name="building" size={12} />
                          {offer.company.sector}
                        </span>
                      )}
                    </div>

                    {offer.required_skills.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {offer.required_skills.slice(0, 6).map((skill) => (
                          <SkillTag key={skill}>{skill}</SkillTag>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-4 border-t border-ink-100 pt-3 sm:border-0 sm:pt-0">
                    <div className="flex items-center gap-3 rounded-lg border border-ink-100 bg-paper-50 px-4 py-2.5">
                      <Icon name="user" size={18} className="text-brand-600" />
                      <div className="text-left">
                        <p className="stat-num text-2xl">{offer.applications_count ?? 0}</p>
                        <p className="label-xs mt-0.5">candidatures</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-ink-100 bg-paper-50/60 px-5 py-3">
                  <Link to={`/company/offers/${offer.id}/applications`}>
                    <Button size="sm">
                      Voir les candidatures
                      <Icon name="arrow-right" size={13} />
                    </Button>
                  </Link>
                  <Link to={`/company/offers/${offer.id}/edit`}>
                    <Button size="sm" variant="secondary">
                      Modifier
                    </Button>
                  </Link>
                  {offer.is_active && (
                    <Button
                      size="sm"
                      variant="danger"
                      loading={busyId === offer.id}
                      onClick={() => deactivate(offer.id)}
                    >
                      Clôturer l'offre
                    </Button>
                  )}
                  <span className="ml-auto font-mono text-2xs uppercase tracking-label text-ink-400">
                    {offer.is_active ? "visible par les étudiants" : "retirée du catalogue"}
                  </span>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
