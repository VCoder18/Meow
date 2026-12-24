import { useEffect, useState, type FormEvent } from "react";

import { api, ApiError } from "../api";
import { useAuth } from "../auth";
import type {
  Education,
  Experience,
  GithubUser,
  School,
  Specialty,
  StudentProfile,
  StudentProfileInput,
} from "../types";
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  Field,
  Input,
  Notice,
  PageHeader,
  SectionTitle,
  Select,
  SkillTag,
  Spinner,
  Textarea,
} from "../ui";

const EMPTY_FORM: StudentProfileInput = {
  headline: "",
  summary: "",
  school_id: null,
  specialty_id: null,
  level: "",
  city: "",
  github_username: "",
  skills: [],
  educations: [],
  experiences: [],
};

function toInput(profile: StudentProfile): StudentProfileInput {
  return {
    headline: profile.headline,
    summary: profile.summary,
    school_id: profile.school_id,
    specialty_id: profile.specialty_id,
    level: profile.level,
    city: profile.city,
    github_username: profile.github_username,
    skills: profile.skills,
    educations: profile.educations,
    experiences: profile.experiences,
  };
}

const EMPTY_EDUCATION: Education = { school: "", degree: "", start_year: null, end_year: null };
const EMPTY_EXPERIENCE: Experience = {
  title: "",
  company: "",
  start_date: "",
  end_date: "",
  description: "",
};

export default function StudentProfilePage() {
  const { user } = useAuth();
  const [form, setForm] = useState<StudentProfileInput>(EMPTY_FORM);
  const [schools, setSchools] = useState<School[]>([]);
  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [skillDraft, setSkillDraft] = useState("");
  const [github, setGithub] = useState<GithubUser | null>(null);
  const [githubLoading, setGithubLoading] = useState(false);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [profile, schoolList] = await Promise.all([api.studentProfile(), api.schools()]);
        if (cancelled) return;
        setForm(toInput(profile));
        setSchools(schoolList);
        if (profile.school_id) setSpecialties(await api.specialties(profile.school_id));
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
  }, []);

  function patch(partial: Partial<StudentProfileInput>) {
    setForm((current) => ({ ...current, ...partial }));
    setNotice("");
  }

  async function changeSchool(schoolId: number | null) {
    patch({ school_id: schoolId, specialty_id: null });
    setSpecialties(schoolId ? await api.specialties(schoolId) : []);
  }

  function addSkill() {
    const value = skillDraft.trim();
    if (!value) return;
    const exists = form.skills.some((skill) => skill.toLowerCase() === value.toLowerCase());
    if (!exists) patch({ skills: [...form.skills, value] });
    setSkillDraft("");
  }

  function updateEducation(index: number, partial: Partial<Education>) {
    patch({
      educations: form.educations.map((item, i) => (i === index ? { ...item, ...partial } : item)),
    });
  }

  function updateExperience(index: number, partial: Partial<Experience>) {
    patch({
      experiences: form.experiences.map((item, i) =>
        i === index ? { ...item, ...partial } : item,
      ),
    });
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const saved = await api.saveStudentProfile(form);
      setForm(toInput(saved));
      setNotice("Profil enregistré.");
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  }

  async function loadGithub() {
    setGithubLoading(true);
    setError("");
    try {
      setGithub(await api.githubProfile());
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : "GitHub indisponible");
    } finally {
      setGithubLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 py-16 font-mono text-2xs uppercase tracking-label text-ink-400">
        <Spinner /> Chargement du profil
      </div>
    );
  }

  if (preview) {
    return (
      <CvPreview
        form={form}
        name={user?.full_name ?? ""}
        email={user?.email ?? ""}
        onBack={() => setPreview(false)}
      />
    );
  }

  return (
    <form onSubmit={save}>
      <PageHeader
        eyebrow={`Espace étudiant · ${user?.full_name ?? "Profil"}`}
        title="Mon profil / CV"
        subtitle="Un CV structuré : ce sont ces informations que les entreprises voient, et c'est ce qui alimente le score de correspondance."
        actions={
          <>
            <Button type="button" variant="secondary" onClick={() => setPreview(true)}>
              Aperçu CV
            </Button>
            <Button type="submit" loading={saving}>
              Enregistrer
            </Button>
          </>
        }
      />

      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} onClose={() => setError("")} />
        </div>
      )}
      {notice && (
        <div className="mb-4">
          <Notice>{notice}</Notice>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Card>
            <SectionTitle index="01" title="Identité" />
            <div className="space-y-4">
              <Field
                label="Titre du profil"
                hint="Ex : Étudiant en Master 1 Informatique, orienté backend."
              >
                <Input
                  value={form.headline}
                  onChange={(event) => patch({ headline: event.target.value })}
                  maxLength={160}
                  placeholder="Étudiant en Master 1 Informatique, orienté backend"
                />
              </Field>

              <Field label="Présentation">
                <Textarea
                  value={form.summary}
                  onChange={(event) => patch({ summary: event.target.value })}
                  maxLength={4000}
                  placeholder="Deux ou trois phrases sur vos projets et ce que vous cherchez."
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="École / université">
                  <Select
                    value={form.school_id ?? ""}
                    onChange={(event) =>
                      changeSchool(event.target.value ? Number(event.target.value) : null)
                    }
                  >
                    <option value="">— Choisir —</option>
                    {schools.map((school) => (
                      <option key={school.id} value={school.id}>
                        {school.name}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Spécialité">
                  <Select
                    value={form.specialty_id ?? ""}
                    disabled={!form.school_id}
                    onChange={(event) =>
                      patch({
                        specialty_id: event.target.value ? Number(event.target.value) : null,
                      })
                    }
                  >
                    <option value="">— Choisir —</option>
                    {specialties.map((specialty) => (
                      <option key={specialty.id} value={specialty.id}>
                        {specialty.name}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Niveau">
                  <Input
                    value={form.level}
                    onChange={(event) => patch({ level: event.target.value })}
                    placeholder="Licence 3, Master 1…"
                    maxLength={40}
                  />
                </Field>

                <Field label="Ville">
                  <Input
                    value={form.city}
                    onChange={(event) => patch({ city: event.target.value })}
                    maxLength={80}
                    placeholder="Alger"
                  />
                </Field>
              </div>
            </div>
          </Card>

          <Card>
            <SectionTitle
              index="02"
              title="Compétences"
              description="Séparées par Entrée ou virgule. Les synonymes sont fusionnés : « JS » devient « javascript », ce qui rend le score fiable."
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
                placeholder="Python, React, PostgreSQL…"
              />
              <Button type="button" variant="secondary" onClick={addSkill}>
                Ajouter
              </Button>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {form.skills.length === 0 && (
                <span className="text-sm text-ink-400">Aucune compétence pour le moment.</span>
              )}
              {form.skills.map((skill) => (
                <SkillTag
                  key={skill}
                  onRemove={() => patch({ skills: form.skills.filter((item) => item !== skill) })}
                  removeLabel={`Retirer ${skill}`}
                >
                  {skill}
                </SkillTag>
              ))}
            </div>
          </Card>

          <Card>
            <SectionTitle
              index="03"
              title="Formation"
              action={
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    patch({ educations: [...form.educations, { ...EMPTY_EDUCATION }] })
                  }
                >
                  ＋ Ajouter
                </Button>
              }
            />

            {form.educations.length === 0 ? (
              <p className="rounded-lg border border-dashed border-ink-200 px-4 py-6 text-center text-sm text-ink-400">
                Ajoutez au moins votre formation actuelle.
              </p>
            ) : (
              <div className="space-y-3">
                {form.educations.map((education, index) => (
                  <div
                    key={index}
                    className="rounded-lg border border-ink-200 bg-paper-50/60 p-3"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span className="ref-code">FORMATION {String(index + 1).padStart(2, "0")}</span>
                      <button
                        type="button"
                        className="font-mono text-2xs uppercase tracking-label text-ink-400 transition hover:text-clay-600"
                        onClick={() =>
                          patch({ educations: form.educations.filter((_, i) => i !== index) })
                        }
                      >
                        Retirer
                      </button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="École">
                        <Input
                          value={education.school}
                          onChange={(event) =>
                            updateEducation(index, { school: event.target.value })
                          }
                        />
                      </Field>
                      <Field label="Diplôme / spécialité">
                        <Input
                          value={education.degree}
                          onChange={(event) =>
                            updateEducation(index, { degree: event.target.value })
                          }
                        />
                      </Field>
                      <Field label="Début">
                        <Input
                          type="number"
                          value={education.start_year ?? ""}
                          onChange={(event) =>
                            updateEducation(index, {
                              start_year: event.target.value ? Number(event.target.value) : null,
                            })
                          }
                        />
                      </Field>
                      <Field label="Fin">
                        <Input
                          type="number"
                          value={education.end_year ?? ""}
                          onChange={(event) =>
                            updateEducation(index, {
                              end_year: event.target.value ? Number(event.target.value) : null,
                            })
                          }
                        />
                      </Field>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <SectionTitle
              index="04"
              title="Expériences et projets"
              action={
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    patch({ experiences: [...form.experiences, { ...EMPTY_EXPERIENCE }] })
                  }
                >
                  ＋ Ajouter
                </Button>
              }
            />

            {form.experiences.length === 0 ? (
              <p className="rounded-lg border border-dashed border-ink-200 px-4 py-6 text-center text-sm text-ink-400">
                Un projet universitaire compte comme une expérience. Décrivez ce que vous avez
                construit.
              </p>
            ) : (
              <div className="space-y-3">
                {form.experiences.map((experience, index) => (
                  <div key={index} className="rounded-lg border border-ink-200 bg-paper-50/60 p-3">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="ref-code">EXPÉRIENCE {String(index + 1).padStart(2, "0")}</span>
                      <button
                        type="button"
                        className="font-mono text-2xs uppercase tracking-label text-ink-400 transition hover:text-clay-600"
                        onClick={() =>
                          patch({ experiences: form.experiences.filter((_, i) => i !== index) })
                        }
                      >
                        Retirer
                      </button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Intitulé">
                        <Input
                          value={experience.title}
                          onChange={(event) =>
                            updateExperience(index, { title: event.target.value })
                          }
                        />
                      </Field>
                      <Field label="Organisation">
                        <Input
                          value={experience.company}
                          onChange={(event) =>
                            updateExperience(index, { company: event.target.value })
                          }
                        />
                      </Field>
                      <Field label="Début">
                        <Input
                          value={experience.start_date}
                          placeholder="2025-02"
                          onChange={(event) =>
                            updateExperience(index, { start_date: event.target.value })
                          }
                        />
                      </Field>
                      <Field label="Fin">
                        <Input
                          value={experience.end_date}
                          placeholder="2025-06"
                          onChange={(event) =>
                            updateExperience(index, { end_date: event.target.value })
                          }
                        />
                      </Field>
                      <div className="sm:col-span-2">
                        <Field label="Description">
                          <Textarea
                            value={experience.description}
                            onChange={(event) =>
                              updateExperience(index, { description: event.target.value })
                            }
                          />
                        </Field>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4 lg:sticky lg:top-6 lg:h-fit">
          <Card>
            <SectionTitle index="GH" title="GitHub" />
            <Field label="Nom d'utilisateur" hint="API publique, mise en cache 24 h.">
              <Input
                value={form.github_username}
                onChange={(event) => patch({ github_username: event.target.value })}
                maxLength={39}
                placeholder="octocat"
              />
            </Field>

            <Button
              type="button"
              variant="secondary"
              className="mt-3 w-full"
              loading={githubLoading}
              onClick={loadGithub}
              disabled={!form.github_username.trim()}
            >
              Enrichir depuis GitHub
            </Button>

            {github && github.source === "unavailable" && (
              <p className="mt-3 rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 text-xs leading-relaxed text-sand-700">
                GitHub ne répond pas pour le moment. Le profil reste utilisable.
              </p>
            )}

            {github && github.source !== "unavailable" && github.source !== "empty" && (
              <div className="mt-4 space-y-3 border-t border-ink-100 pt-3">
                <div className="flex items-center gap-3">
                  {github.avatar_url && (
                    <img
                      src={github.avatar_url}
                      alt=""
                      className="h-10 w-10 rounded-full border border-ink-200"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink-900">
                      {github.name || github.login}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-label text-ink-400">
                      {github.public_repos} dépôts · {github.followers} abonnés
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  {github.languages.slice(0, 6).map((language) => (
                    <SkillTag key={language}>{language}</SkillTag>
                  ))}
                </div>

                <ul className="space-y-1 text-xs">
                  {github.top_repos.slice(0, 3).map((repo) => (
                    <li key={repo.name} className="flex items-baseline justify-between gap-2">
                      <a
                        className="truncate text-brand-700 underline decoration-brand-200 underline-offset-2 hover:text-brand-500"
                        href={repo.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {repo.name}
                      </a>
                      <span className="shrink-0 font-mono text-[10px] text-ink-400">
                        ★ {repo.stars}
                      </span>
                    </li>
                  ))}
                </ul>

                <p className="font-mono text-[10px] uppercase tracking-label text-ink-300">
                  source : {github.source}
                </p>
              </div>
            )}
          </Card>

          <Card className="bg-paper-50/80">
            <p className="label-xs">Conseil</p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-500">
              Renseignez vos compétences avec les mots du marché (« PostgreSQL », « React »). Le
              score de correspondance compare ces mots normalisés à ceux des offres.
            </p>
          </Card>
        </div>
      </div>
    </form>
  );
}

function CvPreview({
  form,
  name,
  email,
  onBack,
}: {
  form: StudentProfileInput;
  name: string;
  email: string;
  onBack: () => void;
}) {
  const hasContent =
    form.headline ||
    form.summary ||
    form.skills.length > 0 ||
    form.educations.length > 0 ||
    form.experiences.length > 0;

  return (
    <div>
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Aperçu avant impression</p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-ink-950">Votre CV</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onBack}>
            ← Retour à l'édition
          </Button>
          <Button onClick={() => window.print()}>Imprimer / PDF</Button>
        </div>
      </div>

      <article className="mx-auto max-w-3xl bg-white p-8 shadow-card sm:p-12">
        <header className="border-b-2 border-ink-900 pb-5">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink-950">{name}</h1>
          <p className="mt-1 text-sm text-ink-600">{form.headline || "Profil étudiant"}</p>
          <p className="mt-2 font-mono text-[11px] tracking-wide text-ink-500">
            {[email, form.city, form.level].filter(Boolean).join("  ·  ")}
          </p>
        </header>

        {!hasContent && (
          <p className="mt-6 rounded border border-dashed border-ink-300 px-4 py-8 text-center text-sm text-ink-400">
            Le CV est vide pour l'instant. Revenez à l'édition et remplissez au moins le titre, vos
            compétences et votre formation.
          </p>
        )}

        {form.summary && (
          <p className="mt-5 text-sm leading-relaxed text-ink-700">{form.summary}</p>
        )}

        {form.skills.length > 0 && (
          <section className="mt-6">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-label text-ink-500">
              Compétences
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-800">
              {form.skills.join("  ·  ")}
            </p>
          </section>
        )}

        {form.educations.length > 0 && (
          <section className="mt-6">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-label text-ink-500">
              Formation
            </h2>
            <ul className="mt-2 space-y-3">
              {form.educations.map((education, index) => (
                <li key={index} className="text-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-semibold text-ink-900">{education.school}</p>
                    <p className="font-mono text-[11px] uppercase tracking-label text-ink-400">
                      {education.start_year ?? "?"} – {education.end_year ?? "?"}
                    </p>
                  </div>
                  <p className="text-ink-600">{education.degree}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {form.experiences.length > 0 && (
          <section className="mt-6">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-label text-ink-500">
              Expériences et projets
            </h2>
            <ul className="mt-2 space-y-4">
              {form.experiences.map((experience, index) => (
                <li key={index} className="text-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-semibold text-ink-900">
                      {experience.title}
                      {experience.company ? (
                        <span className="font-normal text-ink-500"> — {experience.company}</span>
                      ) : null}
                    </p>
                    <p className="font-mono text-[11px] uppercase tracking-label text-ink-400">
                      {experience.start_date} – {experience.end_date || "aujourd'hui"}
                    </p>
                  </div>
                  {experience.description && (
                    <p className="mt-1 leading-relaxed text-ink-600">{experience.description}</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <footer className="mt-8 border-t border-ink-200 pt-3">
          <p className="font-mono text-[10px] uppercase tracking-label text-ink-400">
            Généré depuis DZ-StageTrack
          </p>
        </footer>
      </article>

      <p className="no-print mt-4 text-center font-mono text-2xs uppercase tracking-label text-ink-400">
        <Badge tone="neutral">Astuce</Badge> Choisissez « Enregistrer au format PDF » dans la boîte
        d'impression.
      </p>
    </div>
  );
}
