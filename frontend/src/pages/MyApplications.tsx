import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { api, ApiError } from "../api";
import type { Application, ApplicationStatus } from "../types";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Icon,
  PageHeader,
  ScoreDial,
  Spinner,
  StageTrack,
  StatTile,
  StatusPill,
} from "../ui";

const STATUS_LABELS: Record<ApplicationStatus, string> = {
  RECEIVED: "Reçue",
  UNDER_REVIEW: "En étude",
  INTERVIEW: "Entretien",
  ACCEPTED: "Acceptée",
  REJECTED: "Refusée",
};

const STATUS_ACCENT: Record<ApplicationStatus, "sky" | "sand" | "brand" | "clay"> = {
  RECEIVED: "sky",
  UNDER_REVIEW: "sand",
  INTERVIEW: "brand",
  ACCEPTED: "brand",
  REJECTED: "clay",
};

/** Where a refusal landed, so the rail can stop at the right stage. */
function rejectedFrom(application: Application): ApplicationStatus | null {
  const refusal = [...application.events]
    .reverse()
    .find((event) => event.to_status === "REJECTED");
  return refusal ? (refusal.from_status as ApplicationStatus) : null;
}

export default function MyApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    api
      .myApplications()
      .then((list) => {
        if (!cancelled) setApplications(list);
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

  const counts = useMemo(
    () => ({
      total: applications.length,
      open: applications.filter((item) =>
        ["RECEIVED", "UNDER_REVIEW", "INTERVIEW"].includes(item.status),
      ).length,
      interview: applications.filter((item) => item.status === "INTERVIEW").length,
      accepted: applications.filter((item) => item.status === "ACCEPTED").length,
    }),
    [applications],
  );

  if (loading) {
    return (
      <div className="flex items-center gap-3 py-16 font-mono text-2xs uppercase tracking-label text-ink-400">
        <Spinner /> Chargement de vos candidatures
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Espace étudiant"
        title="Mes candidatures"
        subtitle="Chaque changement de statut est enregistré côté entreprise. Vous voyez le même historique, dans l'ordre."
        actions={
          <Link to="/offers">
            <Button variant="secondary">Voir les offres</Button>
          </Link>
        }
      />

      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} onClose={() => setError("")} />
        </div>
      )}

      {applications.length === 0 ? (
        <EmptyState
          title="Vous n'avez pas encore postulé"
          description="Parcourez les offres, complétez votre profil, puis postulez en un clic. Chaque candidature s'ouvre ici avec son avancement."
          action={
            <Link to="/offers">
              <Button>Parcourir les offres</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile label="Candidatures" value={counts.total} />
            <StatTile label="En cours" value={counts.open} tone="brand" hint="reçue → entretien" />
            <StatTile label="Entretiens" value={counts.interview} tone="sand" />
            <StatTile label="Acceptées" value={counts.accepted} />
          </div>

          <ul className="space-y-4">
            {applications.map((application) => {
              const accent = STATUS_ACCENT[application.status];

              return (
                <li key={application.id}>
                  <Card className="overflow-hidden p-0" accent={accent}>
                    <div className="flex flex-col gap-4 px-5 pb-4 pt-5 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="ref-code">
                            CAN-{String(application.id).padStart(3, "0")} ·{" "}
                            {new Date(application.created_at).toLocaleDateString("fr-FR")}
                          </span>
                          <StatusPill status={application.status} />
                        </div>
                        <h2 className="mt-1.5 font-display text-lg font-semibold leading-snug text-ink-950">
                          {application.offer_title}
                        </h2>
                        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-500">
                          <Icon name="building" size={13} className="text-ink-400" />
                          {application.company_name}
                        </p>

                        {application.cover_message && (
                          <blockquote className="mt-3 max-w-prose border-l-2 border-brand-200 pl-3 text-sm italic leading-relaxed text-ink-600">
                            {application.cover_message}
                          </blockquote>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:shrink-0 sm:items-start">
                        {application.match && (
                          <ScoreDial value={application.match.score} size={72} />
                        )}
                        <Link
                          className="link-quiet inline-flex items-center gap-1 whitespace-nowrap sm:pt-1"
                          to={`/offers/${application.offer_id}`}
                        >
                          Revoir l'offre
                          <Icon name="arrow-right" size={12} />
                        </Link>
                      </div>
                    </div>

                    {/* The lifecycle rail — the reason the product is called StageTrack. */}
                    <div className="border-t border-ink-100 bg-paper-100/50 px-5 py-4">
                      <StageTrack
                        status={application.status}
                        rejectedFrom={rejectedFrom(application)}
                      />
                    </div>

                    <div className="border-t border-ink-100 px-5 py-3">
                      <p className="label-xs mb-1.5">Historique</p>
                      <ol className="divide-y divide-ink-100">
                        {application.events.map((event, index) => (
                          <li
                            key={index}
                            className="flex flex-wrap items-baseline justify-between gap-x-3 py-1.5"
                          >
                            <span className="text-sm text-ink-700">
                              {event.from_status ? (
                                <>
                                  <span className="text-ink-400">
                                    {STATUS_LABELS[event.from_status as ApplicationStatus] ??
                                      event.from_status}
                                  </span>
                                  <span className="mx-1.5 text-ink-300">→</span>
                                </>
                              ) : null}
                              <span className="font-medium">
                                {STATUS_LABELS[event.to_status as ApplicationStatus] ??
                                  event.to_status}
                              </span>
                            </span>
                            <time className="font-mono text-2xs uppercase tracking-label text-ink-400">
                              {new Date(event.created_at).toLocaleString("fr-FR", {
                                day: "2-digit",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </time>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>

          <p className="mt-5 flex flex-wrap items-center gap-2 font-mono text-2xs uppercase tracking-label text-ink-400">
            <Badge tone="neutral">Rappel</Badge>
            Une candidature acceptée ou refusée est définitive.
          </p>
        </>
      )}
    </div>
  );
}
