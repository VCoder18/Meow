import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { api, ApiError } from "../api";
import type { OfferInput, School } from "../types";
import {
  Button,
  Card,
  ErrorBanner,
  Field,
  Input,
  PageHeader,
  SectionTitle,
  Select,
  Spinner,
  StatTile,
  Textarea,
  cn,
} from "../ui";

const EMPTY: OfferInput = {
  title: "",
  description: "",
  city: "",
  duration_months: 3,
  required_skills: [],
  school_ids: [],
};

export default function OfferEditorPage() {
  const { offerId } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(offerId);

  const [form, setForm] = useState<OfferInput>(EMPTY);
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [skillDraft, setSkillDraft] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const schoolList = await api.schools();
        if (cancelled) return;
        setSchools(schoolList);

        if (editing) {
          const offer = await api.offer(Number(offerId));
          if (cancelled) return;
          setForm({
            title: offer.title,
            description: offer.description,
            city: offer.city,
            duration_months: offer.duration_months,
            required_skills: offer.required_skills,
            school_ids: offer.schools.map((school) => school.id),
          });
        }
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
  }, [editing, offerId]);

  function patch(partial: Partial<OfferInput>) {
    setForm((current) => ({ ...current, ...partial }));
  }

  function addSkill() {
    const value = skillDraft.trim();
    if (!value) return;
    if (!form.required_skills.some((skill) => skill.toLowerCase() === value.toLowerCase())) {
      patch({ required_skills: [...form.required_skills, value] });
    }
    setSkillDraft("");
  }

  function toggleSchool(id: number) {
    patch({
      school_ids: form.school_ids.includes(id)
        ? form.school_ids.filter((schoolId) => schoolId !== id)
        : [...form.school_ids, id],
    });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (editing) {
        await api.updateOffer(Number(offerId), form);
      } else {
        await api.createOffer(form);
      }
      navigate("/company");
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 py-16 font-mono text-2xs uppercase tracking-label text-ink-400">
        <Spinner /> Chargement de l'offre
      </div>
    );
  }

  return (
    <form onSubmit={submit}>
      <PageHeader
        eyebrow={editing ? `OFF-${String(offerId).padStart(3, "0")} · Édition` : "Nouvelle offre"}
        title={editing ? "Modifier l'offre" : "Publier une offre"}
        subtitle="Les compétences sont normalisées : « JS » et « JavaScript » comptent pour la même compétence."
        actions={
          <>
            <Button type="button" variant="secondary" onClick={() => navigate("/company")}>
              Annuler
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Enregistrer" : "Publier"}
            </Button>
          </>
        }
      />

      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} onClose={() => setError("")} />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Card>
            <SectionTitle index="01" title="Le stage" />
            <div className="space-y-4">
              <Field label="Titre de l'offre" hint="Ce que l'étudiant lit en premier.">
                <Input
                  required
                  minLength={3}
                  maxLength={160}
                  value={form.title}
                  onChange={(event) => patch({ title: event.target.value })}
                  placeholder="Stage Ingénieur Frontend React"
                />
              </Field>

              <Field label="Description de la mission">
                <Textarea
                  required
                  minLength={10}
                  maxLength={8000}
                  value={form.description}
                  onChange={(event) => patch({ description: event.target.value })}
                  placeholder="Missions, équipe, encadrement, ce que l'étudiant va apprendre…"
                  className="min-h-40"
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Ville">
                  <Input
                    required
                    maxLength={80}
                    value={form.city}
                    onChange={(event) => patch({ city: event.target.value })}
                    placeholder="Alger"
                  />
                </Field>
                <Field label="Durée">
                  <Select
                    value={form.duration_months}
                    onChange={(event) => patch({ duration_months: Number(event.target.value) })}
                  >
                    {[1, 2, 3, 4, 5, 6, 9, 12].map((months) => (
                      <option key={months} value={months}>
                        {months} mois
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            </div>
          </Card>

          <Card>
            <SectionTitle
              index="02"
              title="Compétences demandées"
              description="Chaque compétence compte à égalité dans le score de correspondance affiché aux étudiants."
            />

            <div className="flex gap-2">
              <Input
                value={skillDraft}
                onChange={(event) => setSkillDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === ",") {
                    event.preventDefault();
                    addSkill();
                  }
                }}
                placeholder="React, Python, SQL…"
              />
              <Button type="button" variant="secondary" onClick={addSkill}>
                Ajouter
              </Button>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {form.required_skills.length === 0 && (
                <span className="text-sm text-ink-400">
                  Aucune compétence : le score ne pourra pas être calculé.
                </span>
              )}
              {form.required_skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 rounded border border-ink-200 bg-paper-50 px-2 py-1 font-mono text-2xs uppercase tracking-label text-ink-700"
                >
                  {skill}
                  <button
                    type="button"
                    aria-label={`Retirer ${skill}`}
                    className="text-ink-400 transition hover:text-clay-600"
                    onClick={() =>
                      patch({
                        required_skills: form.required_skills.filter((item) => item !== skill),
                      })
                    }
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-4 lg:sticky lg:top-6 lg:h-fit">
          <Card>
            <SectionTitle
              title="Écoles ciblées"
              description="Ne rien cocher rend l'offre visible par toutes les écoles."
            />
            <div className="space-y-1.5">
              {schools.map((school) => {
                const checked = form.school_ids.includes(school.id);
                return (
                  <button
                    key={school.id}
                    type="button"
                    onClick={() => toggleSchool(school.id)}
                    aria-pressed={checked}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition",
                      checked
                        ? "border-brand-500 bg-brand-50"
                        : "border-ink-200 bg-white hover:border-ink-300",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-ink-800">
                        {school.name}
                      </span>
                      <span className="block font-mono text-[10px] uppercase tracking-label text-ink-400">
                        {school.city}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "grid h-4 w-4 shrink-0 place-items-center rounded border text-[9px]",
                        checked
                          ? "border-brand-600 bg-brand-700 text-paper-50"
                          : "border-ink-300 text-transparent",
                      )}
                      aria-hidden="true"
                    >
                      ✓
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card>
            <p className="label-xs">Aperçu</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <StatTile label="Compétences" value={form.required_skills.length} />
              <StatTile label="Écoles" value={form.school_ids.length} hint="0 = toutes" />
            </div>
            <p className="mt-3 border-t border-ink-100 pt-3 text-xs leading-relaxed text-ink-400">
              Une offre modifiée reste visible avec ses candidatures existantes. La clôture retire
              l'offre du catalogue sans effacer l'historique.
            </p>
          </Card>
        </div>
      </div>
    </form>
  );
}
