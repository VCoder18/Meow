import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { api, ApiError } from "../api";
import type { Application, ApplicationStatus } from "../types";
import {
  Avatar,
  Button,
  Card,
  ErrorBanner,
  Icon,
  ScoreDial,
  SectionTitle,
  SkillTag,
  Spinner,
  StageTrack,
  StatusPill,
} from "../ui";

const STATUS_LABELS: Record<ApplicationStatus, string> = {
  RECEIVED: "Reçue",
  UNDER_REVIEW: "En étude",
  INTERVIEW: "Entretien",
  ACCEPTED: "Acceptée",
  REJECTED: "Refusée",
};

export default function CandidatePage() {
  const { applicationId } = useParams();
  const [application, setApplication] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [moving, setMoving] = useState<ApplicationStatus | null>(null);

  useEffect(() => {
    let cancelled = false;

    api
      .application(Number(applicationId))
      .then((data) => {
        if (!cancelled) setApplication(data);
      })
      .catch((failure) => {
        if (!cancelled) {
          setError(failure instanceof ApiError ? failure.message : "Fiche introuvable");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [applicationId]);

  async function move(status: ApplicationStatus) {
    if (!application) return;
    setMoving(status);
    setError("");
    try {
      setApplication(await api.changeStatus(application.id, status));
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : "Changement impossible");
    } finally {
      setMoving(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 py-16 font-mono text-2xs uppercase tracking-label text-ink-400">
        <Spinner /> Chargement de la fiche
      </div>
    );
  }

  if (!application) {
    return <ErrorBanner message={error || "Cette candidature n'existe pas."} />;
  }

  const student = application.student;
  const refusal = [...application.events]
    .reverse()
    .find((event) => event.to_status === "REJECTED");

  return (
    <div>
      <Link
        to={`/company/offers/${application.offer_id}/applications`}
        className="mb-4 inline-flex items-center gap-1.5 font-mono text-2xs uppercase tracking-label text-ink-400 transition hover:text-ink-800"
      >
        <Icon name="arrow-left" size={12} />
        Retour au pipeline
      </Link>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-ink-200/80 pb-5">
        <div className="flex items-center gap-3">
          <Avatar name={student?.full_name} />
          <div>
            <p className="eyebrow">
              CAN-{String(application.id).padStart(3, "0")} ·{" "}
              {new Date(application.created_at).toLocaleDateString("fr-FR")}
            </p>
            <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink-950">
              {student?.full_name ?? "Candidat"}
            </h1>
            <p className="mt-0.5 text-sm text-ink-500">{application.offer_title}</p>
          </div>
        </div>
        <StatusPill status={application.status} />
      </div>

      <div className="mb-5 rounded-card border border-ink-200 bg-white px-5 py-4 shadow-card">
        <StageTrack
          status={application.status}
          rejectedFrom={(refusal?.from_status as ApplicationStatus) ?? null}
        />
      </div>

      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} onClose={() => setError("")} />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Card>
            <SectionTitle index="01" title="Profil" />
            <p className="text-sm leading-relaxed text-ink-700">
              {student?.headline || "Pas de titre renseigné."}
            </p>
            <dl className="mt-4 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
              {[
                ["École", student?.school_name || "non renseignée"],
                ["Spécialité", student?.specialty_name || "non renseignée"],
                ["Niveau", student?.level || "non renseigné"],
                ["Ville", student?.city || "non renseignée"],
              ].map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-3 border-b border-ink-100 pb-1.5">
                  <dt className="label-xs">{label}</dt>
                  <dd className="text-right text-sm text-ink-700">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <a className="link-quiet" href={`mailto:${student?.email}`}>
                {student?.email}
              </a>
              {student?.github_username && (
                <a
                  className="link-quiet"
                  href={`https://github.com/${student.github_username}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  GitHub · {student.github_username} ↗
                </a>
              )}
            </div>
          </Card>

          <Card>
            <SectionTitle index="02" title="Compétences" />
            {(student?.skills ?? []).length === 0 ? (
              <p className="text-sm text-ink-400">Aucune compétence renseignée.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {(student?.skills ?? []).map((skill) => (
                  <SkillTag key={skill}>{skill}</SkillTag>
                ))}
              </div>
            )}
          </Card>

          {application.cover_message && (
            <Card>
              <SectionTitle index="03" title="Message du candidat" />
              <blockquote className="border-l-2 border-brand-200 pl-4 text-sm leading-relaxed text-ink-600">
                {application.cover_message}
              </blockquote>
            </Card>
          )}

          <Card>
            <SectionTitle index="04" title="Historique" />
            <ol className="divide-y divide-ink-100">
              {application.events.map((event, index) => (
                <li
                  key={index}
                  className="flex flex-wrap items-baseline justify-between gap-x-3 py-2 first:pt-0 last:pb-0"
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
                      {STATUS_LABELS[event.to_status as ApplicationStatus] ?? event.to_status}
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
          </Card>
        </div>

        <div className="space-y-4 lg:sticky lg:top-6 lg:h-fit">
          {application.match && (
            <Card>
              <SectionTitle index="＋" title="Correspondance" />
              <div className="flex justify-center pb-1">
                <ScoreDial value={application.match.score} size={104} label="Score pondéré" />
              </div>
              {application.match.matched.length > 0 && (
                <div className="mt-3">
                  <p className="label-xs text-brand-700">Couvertes</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {application.match.matched.map((skill) => (
                      <span
                        key={skill}
                        className="rounded border border-brand-200 bg-brand-50 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-label text-brand-800"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {application.match.missing.length > 0 && (
                <div className="mt-3">
                  <p className="label-xs text-sand-700">Manquantes</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {application.match.missing.map((skill) => (
                      <span
                        key={skill}
                        className="rounded border border-sand-200 bg-sand-50 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-label text-sand-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          )}

          <Card>
            <SectionTitle index="→" title="Faire avancer" />
            {application.allowed_next.length === 0 ? (
              <p className="rounded-lg bg-ink-50 px-3 py-3 text-sm leading-relaxed text-ink-500">
                Statut final : plus aucun changement n'est possible.
              </p>
            ) : (
              <div className="space-y-2">
                {[...application.allowed_next]
                  .sort((a, b) => (a === "REJECTED" ? 1 : 0) - (b === "REJECTED" ? 1 : 0))
                  .map((status) => (
                    <Button
                      key={status}
                      variant={status === "REJECTED" ? "danger" : "primary"}
                      className="w-full justify-between"
                      loading={moving === status}
                      onClick={() => move(status)}
                    >
                      <span>{STATUS_LABELS[status]}</span>
                      <Icon name="arrow-right" size={14} />
                    </Button>
                  ))}
              </div>
            )}
            <p className="mt-3 text-xs leading-relaxed text-ink-400">
              Le serveur refuse un saut d'étape et renvoie une erreur explicite.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
