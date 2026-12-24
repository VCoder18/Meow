import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { api, ApiError } from "../api";
import type { Offer } from "../types";
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  Field,
  Notice,
  PageHeader,
  ScoreDial,
  SectionTitle,
  SkillTag,
  Spinner,
  Textarea,
} from "../ui";

export default function OfferDetailPage() {
  const { offerId } = useParams();
  const navigate = useNavigate();
  const [offer, setOffer] = useState<Offer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await api.offer(Number(offerId));
        if (!cancelled) setOffer(data);
      } catch (failure) {
        if (!cancelled) {
          setError(failure instanceof ApiError ? failure.message : "Offre introuvable");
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

  async function apply(event: FormEvent) {
    event.preventDefault();
    if (!offer) return;
    setSending(true);
    setError("");
    try {
      await api.apply(offer.id, message.trim());
      navigate("/applications");
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : "Candidature impossible");
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 py-16 font-mono text-2xs uppercase tracking-label text-ink-400">
        <Spinner /> Chargement de l'offre
      </div>
    );
  }

  if (!offer) {
    return (
      <div className="space-y-4">
        <ErrorBanner message={error || "Cette offre n'existe pas ou n'est plus active."} />
        <Link className="link-quiet" to="/offers">
          ← Retour aux offres
        </Link>
      </div>
    );
  }

  const blocked = !offer.school_eligible;
  const hasSchools = offer.schools.length > 0;

  return (
    <div>
      <Link
        to="/offers"
        className="mb-4 inline-flex items-center gap-1.5 font-mono text-2xs uppercase tracking-label text-ink-400 transition hover:text-ink-800"
      >
        ← Toutes les offres
      </Link>

      <PageHeader
        eyebrow={`OFF-${String(offer.id).padStart(3, "0")} · ${offer.company.name}`}
        title={offer.title}
        subtitle={`${offer.city} · ${offer.duration_months} mois · publiée le ${new Date(
          offer.created_at,
        ).toLocaleDateString("fr-FR")}`}
        actions={
          <>
            {offer.already_applied && <Badge tone="success">Candidature envoyée</Badge>}
            {blocked && <Badge tone="warning">Réservée à d'autres écoles</Badge>}
          </>
        }
      />

      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} onClose={() => setError("")} />
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Card>
            <SectionTitle index="01" title="Mission" />
            <p className="whitespace-pre-line text-sm leading-relaxed text-ink-600">
              {offer.description || "L'entreprise n'a pas encore détaillé la mission."}
            </p>
          </Card>

          <Card>
            <SectionTitle
              index="02"
              title="Compétences demandées"
              description="Chaque compétence compte à égalité dans le score de correspondance."
            />
            {offer.required_skills.length === 0 ? (
              <p className="text-sm text-ink-400">Aucune compétence précisée.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {offer.required_skills.map((skill) => (
                  <SkillTag key={skill}>{skill}</SkillTag>
                ))}
              </div>
            )}
          </Card>

          {offer.schools.length > 0 && (
            <Card>
              <SectionTitle
                index="03"
                title="Écoles partenaires"
                description="Seuls les étudiants de ces établissements peuvent postuler."
              />
              <div className="flex flex-wrap gap-2">
                {offer.schools.map((school) => (
                  <span
                    key={school.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-ink-200 bg-paper-50 px-3 py-1 text-xs text-ink-700"
                  >
                    {school.name}
                    <span className="font-mono text-2xs uppercase tracking-label text-ink-400">
                      {school.city}
                    </span>
                  </span>
                ))}
              </div>
              {blocked && (
                <p className="mt-3 rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 text-xs leading-relaxed text-sand-700">
                  Votre école ne figure pas dans cette liste : la candidature est bloquée par le
                  serveur, pas seulement par ce bouton.
                </p>
              )}
            </Card>
          )}

          <Card>
            <SectionTitle
              index={hasSchools ? "04" : "03"}
              title="Postuler"
              description="Le message est optionnel mais aide l'entreprise à trier."
            />
            {offer.already_applied ? (
              <Notice>
                Vous avez déjà postulé à cette offre. Suivez son avancement dans « Mes
                candidatures ».
              </Notice>
            ) : blocked ? (
              <div className="rounded-lg border border-dashed border-ink-300 px-4 py-5 text-center">
                <p className="font-display text-base font-semibold text-ink-800">
                  Candidature indisponible
                </p>
                <p className="mx-auto mt-1 max-w-md text-sm text-ink-500">
                  Cette offre est réservée aux écoles partenaires. Vous pouvez consulter le détail,
                  pas postuler.
                </p>
              </div>
            ) : (
              <form className="space-y-4" onSubmit={apply}>
                <Field
                  label="Message de motivation (optionnel)"
                  hint="Deux ou trois lignes : pourquoi ce stage, et ce que vous savez déjà faire."
                >
                  <Textarea
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    maxLength={2000}
                    placeholder="J'ai développé deux applications React à l'université et je souhaite travailler sur votre design system."
                  />
                </Field>
                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" loading={sending}>
                    Envoyer ma candidature
                  </Button>
                  <span className="font-mono text-2xs uppercase tracking-label text-ink-400">
                    une seule candidature par offre
                  </span>
                </div>
              </form>
            )}
          </Card>
        </div>

        <div className="space-y-4 lg:sticky lg:top-6 lg:h-fit">
          {offer.match && (
            <Card>
              <SectionTitle index="＋" title="Votre correspondance" />
              <div className="flex items-center gap-4 pb-1">
                <ScoreDial value={offer.match.score} size={92} label="Score pondéré" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-relaxed text-ink-600">
                    {offer.match.matched.length} compétence
                    {offer.match.matched.length === 1 ? "" : "s"} couverte
                    {offer.match.matched.length === 1 ? "" : "s"} sur{" "}
                    {offer.match.matched.length + offer.match.missing.length}.
                  </p>
                </div>
              </div>

              {offer.match.matched.length > 0 && (
                <div className="mt-4">
                  <p className="label-xs text-brand-700">Vous avez</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {offer.match.matched.map((skill) => (
                      <span
                        key={skill}
                        className="rounded border border-brand-200 bg-brand-50 px-2 py-0.5 font-mono text-2xs uppercase tracking-label text-brand-800"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {offer.match.missing.length > 0 && (
                <div className="mt-4">
                  <p className="label-xs text-sand-700">À renforcer</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {offer.match.missing.map((skill) => (
                      <span
                        key={skill}
                        className="rounded border border-sand-200 bg-sand-50 px-2 py-0.5 font-mono text-2xs uppercase tracking-label text-sand-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <p className="mt-4 border-t border-ink-100 pt-3 text-xs leading-relaxed text-ink-400">
                Ce score est un indicateur, pas un filtre : il ne bloque jamais une candidature.
              </p>
            </Card>
          )}

          <Card>
            <SectionTitle index="—" title="L'entreprise" />
            <p className="font-display text-lg font-semibold text-ink-950">{offer.company.name}</p>
            <p className="mt-1 text-sm text-ink-500">
              {[offer.company.sector, offer.company.city].filter(Boolean).join(" · ") ||
                "Secteur non renseigné"}
            </p>
            {offer.company.website && (
              <a
                className="link-quiet mt-3 inline-block"
                href={offer.company.website}
                target="_blank"
                rel="noreferrer"
              >
                Visiter le site ↗
              </a>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
