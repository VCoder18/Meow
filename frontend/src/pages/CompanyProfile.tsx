import { useEffect, useState, type FormEvent } from "react";

import { api, ApiError } from "../api";
import type { Company } from "../types";
import {
  Button,
  Card,
  ErrorBanner,
  Field,
  Input,
  Notice,
  PageHeader,
  SectionTitle,
  Spinner,
  Textarea,
} from "../ui";

const EMPTY: Omit<Company, "user_id"> = {
  name: "",
  sector: "",
  description: "",
  city: "",
  website: "",
  logo_url: "",
};

export default function CompanyProfilePage() {
  const [form, setForm] = useState<Omit<Company, "user_id">>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;

    api
      .companyProfile()
      .then((company) => {
        if (cancelled) return;
        setForm({
          name: company.name,
          sector: company.sector,
          description: company.description,
          city: company.city,
          website: company.website,
          logo_url: company.logo_url,
        });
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

  function patch(partial: Partial<Omit<Company, "user_id">>) {
    setForm((current) => ({ ...current, ...partial }));
    setNotice("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const saved = await api.saveCompanyProfile(form);
      setForm({
        name: saved.name,
        sector: saved.sector,
        description: saved.description,
        city: saved.city,
        website: saved.website,
        logo_url: saved.logo_url,
      });
      setNotice("Profil entreprise enregistré.");
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 py-16 font-mono text-2xs uppercase tracking-label text-ink-400">
        <Spinner /> Chargement du profil
      </div>
    );
  }

  return (
    <form onSubmit={submit}>
      <PageHeader
        eyebrow="Espace entreprise · Identité"
        title="Profil entreprise"
        subtitle="Ces informations apparaissent sur chaque offre que vous publiez."
        actions={
          <Button type="submit" loading={saving}>
            Enregistrer
          </Button>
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

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Card>
          <SectionTitle index="01" title="Identité de l'entreprise" />
          <div className="space-y-4">
            <Field label="Nom de l'entreprise">
              <Input
                required
                value={form.name}
                onChange={(event) => patch({ name: event.target.value })}
                maxLength={120}
                placeholder="Atlas Telecom"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Secteur">
                <Input
                  value={form.sector}
                  onChange={(event) => patch({ sector: event.target.value })}
                  placeholder="Télécoms, Data, Mobilité…"
                  maxLength={80}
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

            <Field
              label="Description"
              hint="Deux phrases : ce que fait l'entreprise et pourquoi on y fait un stage."
            >
              <Textarea
                value={form.description}
                onChange={(event) => patch({ description: event.target.value })}
                maxLength={3000}
                placeholder="Opérateur télécom algérien. Les stagiaires travaillent sur des outils internes de supervision réseau."
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Site web">
                <Input
                  type="url"
                  value={form.website}
                  onChange={(event) => patch({ website: event.target.value })}
                  placeholder="https://exemple.dz"
                />
              </Field>
              <Field label="URL du logo" hint="Image publique (https).">
                <Input
                  type="url"
                  value={form.logo_url}
                  onChange={(event) => patch({ logo_url: event.target.value })}
                  placeholder="https://exemple.dz/logo.png"
                />
              </Field>
            </div>
          </div>
        </Card>

        <div className="space-y-4 lg:sticky lg:top-6 lg:h-fit">
          <Card>
            <p className="label-xs">Aperçu sur une offre</p>
            <div className="mt-3 flex items-center gap-3">
              {form.logo_url ? (
                <img
                  src={form.logo_url}
                  alt=""
                  className="h-10 w-10 rounded-md border border-ink-200 object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="grid h-10 w-10 place-items-center rounded-md bg-brand-700 font-display text-sm font-semibold text-paper-50"
                >
                  {(form.name || "?").slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate font-display text-base font-semibold text-ink-950">
                  {form.name || "Nom de l'entreprise"}
                </p>
                <p className="truncate font-mono text-[10px] uppercase tracking-label text-ink-400">
                  {[form.sector, form.city].filter(Boolean).join(" · ") || "secteur · ville"}
                </p>
              </div>
            </div>
            <p className="mt-3 line-clamp-3 border-t border-ink-100 pt-3 text-xs leading-relaxed text-ink-500">
              {form.description || "La description apparaîtra ici, sous le nom de l'entreprise."}
            </p>
          </Card>

          <Card className="bg-paper-50/80">
            <p className="label-xs">Conseil</p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-500">
              Un logo carré (PNG, fond clair) et une description de deux phrases suffisent : les
              étudiants décident de postuler à partir de ces éléments.
            </p>
          </Card>
        </div>
      </div>
    </form>
  );
}
