import { useEffect, useState, type DragEvent } from "react";
import { Link, useParams } from "react-router-dom";

import { api, ApiError } from "../api";
import type { Application, ApplicationStatus, Offer } from "../types";
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Icon,
  PageHeader,
  ScoreDial,
  Spinner,
  cn,
} from "../ui";

const COLUMNS: { status: ApplicationStatus; title: string; dot: string }[] = [
  { status: "RECEIVED", title: "Reçues", dot: "bg-sky-500" },
  { status: "UNDER_REVIEW", title: "En étude", dot: "bg-sand-500" },
  { status: "INTERVIEW", title: "Entretien", dot: "bg-brand-500" },
  { status: "ACCEPTED", title: "Acceptées", dot: "bg-brand-700" },
  { status: "REJECTED", title: "Refusées", dot: "bg-clay-500" },
];

/**
 * The card is an <a>, and a plain <a> is draggable by default — which is why
 * dragging it used to carry a URL around instead of the card. The link below
 * opts out with `draggable={false}` so the drag starts from the wrapper, whose
 * drag image is the card itself.
 */
const DRAG_MIME = "application/x-stagetrack-application";

export default function PipelinePage() {
  const { offerId } = useParams();
  const [offer, setOffer] = useState<Offer | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [overStatus, setOverStatus] = useState<ApplicationStatus | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [offerData, applicationList] = await Promise.all([
          api.offer(Number(offerId)),
          api.offerApplications(Number(offerId)),
        ]);
        if (cancelled) return;
        setOffer(offerData);
        setApplications(applicationList);
      } catch (failure) {
        if (!cancelled) {
          setError(failure instanceof ApiError ? failure.message : "Chargement impossible");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [offerId]);

  const dragging = applications.find((application) => application.id === draggingId) ?? null;

  /** The server states the legal moves; the board never invents its own rules. */
  function canDrop(application: Application | null, target: ApplicationStatus): boolean {
    return Boolean(application && application.status !== target && application.allowed_next.includes(target));
  }

  function startDrag(event: DragEvent<HTMLDivElement>, application: Application) {
    if (savingId === application.id || application.allowed_next.length === 0) {
      event.preventDefault();
      return;
    }

    event.dataTransfer.setData(DRAG_MIME, String(application.id));
    // Firefox refuses to start a drag unless some data is set.
    event.dataTransfer.setData("text/plain", String(application.id));
    event.dataTransfer.effectAllowed = "move";

    const rect = event.currentTarget.getBoundingClientRect();
    event.dataTransfer.setDragImage(
      event.currentTarget,
      event.clientX - rect.left,
      event.clientY - rect.top,
    );

    setDraggingId(application.id);
    setError("");
  }

  function endDrag() {
    setDraggingId(null);
    setOverStatus(null);
  }

  async function moveTo(target: ApplicationStatus) {
    const application = dragging;
    setDraggingId(null);
    setOverStatus(null);
    if (!application || !canDrop(application, target)) return;

    const previousStatus = application.status;
    setSavingId(application.id);
    setError("");
    setApplications((list) =>
      list.map((item) => (item.id === application.id ? { ...item, status: target } : item)),
    );

    try {
      const updated = await api.changeStatus(application.id, target);
      setApplications((list) =>
        list.map((item) => (item.id === application.id ? updated : item)),
      );
    } catch (failure) {
      setApplications((list) =>
        list.map((item) =>
          item.id === application.id ? { ...item, status: previousStatus } : item,
        ),
      );
      setError(
        failure instanceof ApiError ? failure.message : "Déplacement impossible, réessayez",
      );
    } finally {
      setSavingId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 py-16 font-mono text-2xs uppercase tracking-label text-ink-400">
        <Spinner /> Chargement du pipeline
      </div>
    );
  }

  return (
    <div>
      <Link
        to="/company"
        className="mb-4 inline-flex items-center gap-1.5 font-mono text-2xs uppercase tracking-label text-ink-400 transition hover:text-ink-800"
      >
        ← Tableau de bord
      </Link>

      <PageHeader
        eyebrow="Pipeline de candidatures"
        title={offer ? offer.title : "Candidatures"}
        subtitle={`${applications.length} candidature(s). Glissez une fiche vers une colonne pour la faire avancer : le serveur refuse tout mouvement hors de l'ordre du processus.`}
        actions={
          offer && (
            <Link to={`/offers/${offer.id}`}>
              <Button variant="secondary" size="sm">
                Voir l'offre
              </Button>
            </Link>
          )
        }
      />

      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} onClose={() => setError("")} />
        </div>
      )}

      {applications.length === 0 ? (
        <EmptyState
          title="Aucune candidature"
          description="Dès qu'un étudiant postule, sa fiche apparaît ici avec son score de correspondance."
          glyph="⇄"
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          {COLUMNS.map((column) => {
            const cards = applications.filter(
              (application) => application.status === column.status,
            );
            const isTarget = canDrop(dragging, column.status);
            const isHovered = overStatus === column.status && isTarget;
            const isSource = dragging?.status === column.status;
            const isDimmed = Boolean(dragging) && !isTarget && !isSource;

            return (
              <section
                key={column.status}
                aria-label={`${column.title} — ${cards.length} candidature(s)`}
                onDragOver={(event) => {
                  if (!isTarget) return;
                  // Only preventDefault on a legal target: everywhere else the
                  // browser shows its own "cannot drop" cursor.
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  if (overStatus !== column.status) setOverStatus(column.status);
                }}
                onDragLeave={(event) => {
                  const next = event.relatedTarget as Node | null;
                  if (next && event.currentTarget.contains(next)) return;
                  if (overStatus === column.status) setOverStatus(null);
                }}
                onDrop={(event) => {
                  if (!isTarget) return;
                  event.preventDefault();
                  moveTo(column.status);
                }}
                className={cn(
                  "flex flex-col rounded-card border bg-paper-50/70 transition",
                  isHovered
                    ? "border-brand-500 bg-brand-50/70 ring-2 ring-brand-300"
                    : isTarget
                      ? "border-dashed border-brand-400 bg-brand-50/40"
                      : "border-ink-200",
                  isDimmed && "opacity-55",
                )}
              >
                <header className="flex items-center justify-between gap-2 border-b border-ink-200 px-3 py-2.5">
                  <h2 className="flex items-center gap-2 font-mono text-2xs font-medium uppercase tracking-label text-ink-600">
                    <span className={cn("h-1.5 w-1.5 rounded-full", column.dot)} aria-hidden="true" />
                    {column.title}
                  </h2>
                  <span className="rounded-full bg-white px-2 py-0.5 font-mono text-2xs font-semibold text-ink-600 ring-1 ring-inset ring-ink-200">
                    {cards.length}
                  </span>
                </header>

                <div className="flex-1 space-y-2 p-2">
                  {cards.length === 0 && (
                    <p
                      className={cn(
                        "rounded-lg border border-dashed px-3 py-6 text-center font-mono text-2xs uppercase tracking-label",
                        isHovered
                          ? "border-brand-400 bg-white/60 text-brand-700"
                          : "border-ink-200 text-ink-300",
                      )}
                    >
                      {isHovered ? "Déposez ici" : "Vide"}
                    </p>
                  )}

                  {cards.map((application) => {
                    const isDragged = draggingId === application.id;
                    const isSaving = savingId === application.id;
                    const isMovable = application.allowed_next.length > 0;

                    return (
                      <div
                        key={application.id}
                        draggable={!isSaving && isMovable}
                        onDragStart={(event) => startDrag(event, application)}
                        onDragEnd={endDrag}
                        className={cn(
                          "group rounded-lg border border-ink-200 bg-white shadow-sm transition",
                          isMovable && "cursor-grab active:cursor-grabbing hover:shadow-card",
                          isDragged && "opacity-40",
                          isSaving && "ring-2 ring-brand-300",
                        )}
                      >
                        <Link
                          to={`/company/applications/${application.id}`}
                          draggable={false}
                          className="block p-3"
                        >
                          <div className="flex items-start gap-2">
                            <Avatar name={application.student?.full_name} size="sm" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-ink-900">
                                {application.student?.full_name ?? "Candidat"}
                              </p>
                              <p className="truncate font-mono text-[10px] uppercase tracking-label text-ink-400">
                                {[application.student?.school_name, application.student?.level]
                                  .filter(Boolean)
                                  .join(" · ") || "profil incomplet"}
                              </p>
                            </div>
                            {isMovable && (
                              <Icon
                                name="grip"
                                size={14}
                                className="mt-0.5 text-ink-300 transition group-hover:text-ink-500"
                              />
                            )}
                          </div>

                          {application.match && (
                            <div className="mt-2 flex items-center justify-between gap-2">
                              <p className="font-mono text-[10px] uppercase tracking-label text-ink-400">
                                {new Date(application.created_at).toLocaleDateString("fr-FR", {
                                  day: "2-digit",
                                  month: "short",
                                })}
                              </p>
                              <ScoreDial
                                value={application.match.score}
                                size={42}
                                showLabel={false}
                              />
                            </div>
                          )}

                          {!application.match && (
                            <p className="mt-2 font-mono text-[10px] uppercase tracking-label text-ink-400">
                              {new Date(application.created_at).toLocaleDateString("fr-FR", {
                                day: "2-digit",
                                month: "short",
                              })}
                            </p>
                          )}

                          {isSaving && (
                            <p className="mt-1.5 flex items-center gap-1 font-mono text-[10px] uppercase tracking-label text-brand-600">
                              <Spinner /> Enregistrement
                            </p>
                          )}
                        </Link>
                      </div>
                    );
                  })}

                  {!isSource && isTarget && cards.length > 0 && (
                    <p className="rounded-lg border border-dashed border-brand-300 px-3 py-2 text-center font-mono text-[10px] uppercase tracking-label text-brand-600/80">
                      Déposer dans {column.title.toLowerCase()}
                    </p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {applications.length > 0 && (
        <Card className="mt-5 bg-paper-50/80">
          <p className="label-xs">Règle métier</p>
          <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-ink-600">
            Reçue → En étude → Entretien → Acceptée ou Refusée. Une colonne grisée n'est pas une
            étape légale depuis la fiche que vous tenez, et une candidature acceptée ou refusée ne
            peut plus changer.
          </p>
        </Card>
      )}
    </div>
  );
}
