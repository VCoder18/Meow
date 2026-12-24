import {
  useEffect,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

import { subscribeToNetwork } from "./api";
import type { ApplicationStatus } from "./types";

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

/* ------------------------------------------------------------------ brand */

export function BrandMark({
  tone = "light",
  size = "md",
}: {
  tone?: "light" | "dark";
  size?: "sm" | "md";
}) {
  const mark = size === "sm" ? 14 : 17;

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={cn(
          "grid place-items-center rounded-md bg-brand-700 text-sand-200 ring-1 ring-inset ring-brand-600",
          size === "sm" ? "h-7 w-7" : "h-9 w-9",
        )}
      >
        {/* A rising three-stage rail — the mark is the product's own subject. */}
        <svg
          viewBox="0 0 20 20"
          width={mark}
          height={mark}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M4.6 15.4V11.6" />
          <path d="M10 15.4V7.6" />
          <path d="M15.4 15.4V3.6" />
        </svg>
      </span>
      <span className="leading-tight">
        <span
          className={cn(
            "block whitespace-nowrap font-display font-semibold tracking-tight",
            size === "sm" ? "text-sm" : "text-base",
            tone === "light" ? "text-ink-900" : "text-paper-50",
          )}
        >
          DZ-StageTrack
        </span>
        <span
          className={cn(
            "block font-mono text-[10px] uppercase tracking-label",
            tone === "light" ? "text-ink-400" : "text-brand-200/70",
          )}
        >
          Stages &amp; PFE
        </span>
      </span>
    </span>
  );
}

/* ---------------------------------------------------------------- feedback */

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Chargement"
      className={cn(
        "inline-block h-4 w-4 animate-spin rounded-full border-2 border-ink-200 border-t-brand-600",
        className,
      )}
    />
  );
}

export function FullScreenLoader({ label = "Chargement…" }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-paper">
      <span className="grid h-12 w-12 animate-pulse place-items-center rounded-lg bg-brand-700 font-mono text-sm font-semibold text-sand-200">
        ST
      </span>
      <p className="font-mono text-2xs uppercase tracking-label text-ink-400">{label}</p>
    </div>
  );
}

export function ErrorBanner({ message, onClose }: { message: string; onClose?: () => void }) {
  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-lg border border-clay-200 bg-clay-50 px-4 py-3 text-sm text-clay-700"
    >
      <span className="flex items-start gap-2">
        <span aria-hidden="true" className="font-mono text-xs font-semibold">
          !
        </span>
        {message}
      </span>
      {onClose && (
        <button
          type="button"
          className="text-clay-500 transition hover:text-clay-700"
          onClick={onClose}
          aria-label="Fermer"
        >
          ✕
        </button>
      )}
    </div>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="flex items-start gap-2 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800"
    >
      <span aria-hidden="true" className="font-mono text-xs font-semibold">
        ✓
      </span>
      {children}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  glyph,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  glyph?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-card border border-dashed border-ink-300 bg-paper-50/70 px-6 py-14 text-center">
      <div aria-hidden="true" className="relative">
        {glyph ?? <EmptyRegister />}
      </div>
      <div>
        <p className="font-display text-lg font-semibold text-ink-800">{title}</p>
        <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-ink-500">{description}</p>
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

/* Drawn, not an emoji: an empty register card with a filed rule and a stamp. */
function EmptyRegister() {
  return (
    <svg width="86" height="70" viewBox="0 0 86 70" fill="none">
      <rect
        x="10.5"
        y="6.5"
        width="55"
        height="65"
        rx="3"
        className="fill-white stroke-ink-300"
        strokeWidth="1.2"
        transform="rotate(-6 38 39)"
      />
      <rect x="21.5" y="0.5" width="55" height="65" rx="3" className="fill-white stroke-ink-300" strokeWidth="1.2" transform="rotate(4 49 33)" />
      <path d="M32 18h33M32 26h33M32 34h22" className="stroke-ink-200" strokeWidth="1.6" strokeLinecap="round" transform="rotate(4 49 33)" />
      <circle cx="63" cy="49" r="11" className="fill-sand-100 stroke-sand-300" strokeWidth="1.2" transform="rotate(4 49 33)" />
      <path d="M58.5 49.5l3 3 6-6.5" className="stroke-sand-600" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" transform="rotate(4 49 33)" />
    </svg>
  );
}

/* ----------------------------------------------------------------- controls */

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost" | "dark" | "accent";
  size?: "sm" | "md";
  loading?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  const variants = {
    primary:
      "bg-brand-700 text-paper-50 shadow-sm hover:bg-brand-600 disabled:bg-brand-700/40",
    secondary:
      "border border-ink-200 bg-white text-ink-800 shadow-inset hover:border-ink-300 hover:bg-paper-50",
    danger: "border border-clay-200 bg-clay-50 text-clay-700 hover:bg-clay-100",
    ghost: "text-ink-600 hover:bg-ink-100 hover:text-ink-900",
    dark: "bg-ink-900 text-paper-50 hover:bg-ink-800",
    accent: "bg-sand-300 text-ink-950 shadow-sm hover:bg-sand-200",
  } as const;

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition active:translate-y-px",
        size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm",
        variants[variant],
        (disabled || loading) && "cursor-not-allowed opacity-70 active:translate-y-0",
        className,
      )}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <Spinner className="border-white/40 border-t-white" />}
      {children}
    </button>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  const { className, ...rest } = props;
  return <input className={cn("field-input", className)} {...rest} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className, ...rest } = props;
  return <textarea className={cn("field-input min-h-24 resize-y", className)} {...rest} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  const { className, children, ...rest } = props;
  return (
    <select className={cn("field-input pr-8", className)} {...rest}>
      {children}
    </select>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="label-xs">{label}</span>
      {children}
      {hint && <span className="block text-xs leading-relaxed text-ink-400">{hint}</span>}
    </label>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-start justify-between gap-3 rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-left transition hover:border-ink-300"
    >
      <span>
        <span className="block text-sm font-medium text-ink-800">{label}</span>
        {description && (
          <span className="mt-0.5 block text-xs leading-relaxed text-ink-400">{description}</span>
        )}
      </span>
      <span
        className={cn(
          "mt-0.5 grid h-5 w-9 shrink-0 place-items-center rounded-full p-0.5 transition",
          checked ? "bg-brand-600" : "bg-ink-200",
        )}
      >
        <span
          className={cn(
            "h-4 w-4 rounded-full bg-white shadow transition",
            checked ? "translate-x-2" : "translate-x-0",
          )}
        />
      </span>
    </button>
  );
}

/* ----------------------------------------------------------------- surfaces */

const ACCENT_RULES = {
  brand: "border-t-[3px] border-t-brand-500",
  sand: "border-t-[3px] border-t-sand-400",
  clay: "border-t-[3px] border-t-clay-400",
  sky: "border-t-[3px] border-t-sky-500",
} as const;

export function Card({
  children,
  className,
  accent,
}: {
  children: ReactNode;
  className?: string;
  /** Thin colour rule along the top edge — the tab of a filed dossier. */
  accent?: keyof typeof ACCENT_RULES;
}) {
  return (
    <div className={cn("card p-5", accent && ACCENT_RULES[accent], className)}>{children}</div>
  );
}

export function SectionTitle({
  index,
  title,
  description,
  action,
}: {
  index?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-ink-100 pb-3">
      <div className="flex items-start gap-3">
        {index && (
          <span className="mt-0.5 font-mono text-2xs font-semibold tracking-label text-brand-600">
            {index}
          </span>
        )}
        <div>
          <h2 className="font-display text-base font-semibold text-ink-950">{title}</h2>
          {description && (
            <p className="mt-0.5 max-w-prose text-xs leading-relaxed text-ink-400">{description}</p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}

export type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "brand" | "sand";

const toneClasses: Record<Tone, string> = {
  neutral: "bg-ink-100 text-ink-700",
  info: "bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-200",
  success: "bg-brand-50 text-brand-800 ring-1 ring-inset ring-brand-200",
  warning: "bg-sand-100 text-sand-700 ring-1 ring-inset ring-sand-200",
  danger: "bg-clay-50 text-clay-700 ring-1 ring-inset ring-clay-200",
  brand: "bg-brand-700 text-paper-50",
  sand: "bg-sand-200 text-ink-950",
};

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: Tone;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-2xs font-medium uppercase tracking-label",
        toneClasses[tone],
      )}
    >
      {children}
    </span>
  );
}

export function SkillTag({
  children,
  tone = "neutral",
  onRemove,
  removeLabel,
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "warning";
  onRemove?: () => void;
  removeLabel?: string;
}) {
  const tones = {
    neutral: "border-ink-200 bg-paper-50 text-ink-700",
    success: "border-brand-200 bg-brand-50 text-brand-800",
    warning: "border-sand-200 bg-sand-50 text-sand-700",
  } as const;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-2xs uppercase tracking-label",
        tones[tone],
      )}
    >
      {children}
      {onRemove && (
        <button
          type="button"
          aria-label={removeLabel ?? "Retirer"}
          onClick={onRemove}
          className="-mr-0.5 grid h-4 w-4 place-items-center rounded text-ink-400 transition hover:bg-clay-100 hover:text-clay-700"
        >
          ✕
        </button>
      )}
    </span>
  );
}

const STATUS_LABELS: Record<ApplicationStatus, string> = {
  RECEIVED: "Reçue",
  UNDER_REVIEW: "En étude",
  INTERVIEW: "Entretien",
  ACCEPTED: "Acceptée",
  REJECTED: "Refusée",
};

const STATUS_DOTS: Record<ApplicationStatus, string> = {
  RECEIVED: "bg-sky-500",
  UNDER_REVIEW: "bg-sand-500",
  INTERVIEW: "bg-brand-500",
  ACCEPTED: "bg-brand-600",
  REJECTED: "bg-clay-500",
};

const STATUS_TONES: Record<ApplicationStatus, string> = {
  RECEIVED: "bg-sky-50 text-sky-800 ring-sky-200",
  UNDER_REVIEW: "bg-sand-50 text-sand-700 ring-sand-200",
  INTERVIEW: "bg-brand-50 text-brand-800 ring-brand-200",
  ACCEPTED: "bg-brand-700 text-paper-50 ring-brand-700",
  REJECTED: "bg-clay-50 text-clay-700 ring-clay-200",
};

export function StatusPill({ status }: { status: ApplicationStatus }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 font-mono text-2xs font-medium uppercase tracking-label ring-1 ring-inset",
        STATUS_TONES[status],
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", STATUS_DOTS[status])} aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function Avatar({ name, size = "md" }: { name?: string | null; size?: "sm" | "md" }) {
  const initials = (name ?? "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-brand-700 font-display font-semibold text-paper-50 ring-1 ring-inset ring-brand-600",
        size === "sm" ? "h-7 w-7 text-[10px]" : "h-10 w-10 text-sm",
      )}
    >
      {initials || "?"}
    </span>
  );
}

/* ------------------------------------------------------------------- icons */

export type IconName =
  | "search"
  | "pin"
  | "clock"
  | "layers"
  | "user"
  | "building"
  | "arrow-right"
  | "arrow-left"
  | "check"
  | "close"
  | "grip"
  | "print"
  | "folder"
  | "chevron-right";

const ICON_PATHS: Record<Exclude<IconName, "grip">, ReactNode> = {
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6.6" />
      <path d="m15.6 15.6 4.4 4.4" />
    </>
  ),
  pin: (
    <>
      <path d="M12 20.5s6.3-6 6.3-10.6a6.3 6.3 0 1 0-12.6 0C5.7 14.5 12 20.5 12 20.5Z" />
      <circle cx="12" cy="9.8" r="2.3" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 7.4V12l3 1.8" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3.2 8 4.3-8 4.3-8-4.3 8-4.3Z" />
      <path d="m4.4 12.2 7.6 4.1 7.6-4.1" />
      <path d="m4.4 16.6 7.6 4.1 7.6-4.1" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.2" r="3.4" />
      <path d="M5.2 20c.9-3.2 3.5-4.9 6.8-4.9s5.9 1.7 6.8 4.9" />
    </>
  ),
  building: (
    <>
      <path d="M4.2 20V6.6L11.8 3v17" />
      <path d="M11.8 9.2h8V20" />
      <path d="M7.2 8.4h1.8M7.2 12h1.8M7.2 15.6h1.8M15 12.4h1.6M15 16h1.6" />
    </>
  ),
  "arrow-right": (
    <>
      <path d="M4.4 12h14.4" />
      <path d="m13 6.2 5.8 5.8-5.8 5.8" />
    </>
  ),
  "arrow-left": (
    <>
      <path d="M19.6 12H5.2" />
      <path d="m11 6.2-5.8 5.8L11 17.8" />
    </>
  ),
  check: <path d="m4.8 12.6 4.8 4.8L19.2 6.6" />,
  close: <path d="M6.4 6.4l11.2 11.2M17.6 6.4 6.4 17.6" />,
  print: (
    <>
      <path d="M7.2 9.2V3.6h9.6v5.6" />
      <rect x="3.6" y="9.2" width="16.8" height="7.6" rx="1.6" />
      <path d="M7.2 16.4h9.6v4H7.2z" />
    </>
  ),
  folder: (
    <path d="M3.6 7.6A1.6 1.6 0 0 1 5.2 6h3.9l2 2.6h7.7a1.6 1.6 0 0 1 1.6 1.6v7.2a1.6 1.6 0 0 1-1.6 1.6H5.2a1.6 1.6 0 0 1-1.6-1.6Z" />
  ),
  "chevron-right": <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />,
};

export function Icon({
  name,
  size = 16,
  strokeWidth = 1.5,
  className,
}: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  if (name === "grip") {
    return (
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        aria-hidden="true"
        className={cn("shrink-0", className)}
        fill="currentColor"
      >
        <circle cx="9" cy="6" r="1.3" />
        <circle cx="15" cy="6" r="1.3" />
        <circle cx="9" cy="12" r="1.3" />
        <circle cx="15" cy="12" r="1.3" />
        <circle cx="9" cy="18" r="1.3" />
        <circle cx="15" cy="18" r="1.3" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

/* ------------------------------------------------------------------ metrics */

export function Meter({
  value,
  label,
  caption,
  tone,
}: {
  value: number;
  label?: string;
  caption?: string;
  tone?: "brand" | "sand" | "clay";
}) {
  const safe = Math.max(0, Math.min(100, value));
  const color =
    tone === "clay"
      ? "bg-clay-500"
      : tone === "sand"
        ? "bg-sand-500"
        : safe >= 75
          ? "bg-brand-600"
          : safe >= 40
            ? "bg-sand-500"
            : "bg-clay-500";

  return (
    <div className="space-y-1">
      {(label || caption) && (
        <div className="flex items-center justify-between gap-2 font-mono text-2xs uppercase tracking-label text-ink-400">
          <span className="truncate">{label}</span>
          <span className="shrink-0 font-semibold text-ink-700">{caption ?? `${safe}%`}</span>
        </div>
      )}
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-ink-100"
        role="meter"
        aria-valuenow={safe}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "Correspondance"}
      >
        <div
          className={cn("h-full rounded-full transition-all duration-500", color)}
          style={{ width: `${safe}%` }}
        />
      </div>
    </div>
  );
}

export function ScoreBar({ score, label }: { score: number; label?: string }) {
  return <Meter value={score} label={label ?? "Correspondance"} />;
}

/**
 * The signature metric: a filed dossier's correspondence score as a calibrated
 * dial rather than a progress bar. The 75 % tick is drawn because that is the
 * threshold the catalogue calls a strong match.
 */
export function ScoreDial({
  value,
  size = 74,
  label = "Correspondance",
  showLabel = true,
  className,
}: {
  value: number;
  size?: number;
  label?: string;
  showLabel?: boolean;
  className?: string;
}) {
  const safe = Math.max(0, Math.min(100, value));
  const stroke = Math.max(4, Math.round(size * 0.075));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - safe / 100);
  const arc =
    safe >= 75 ? "stroke-brand-600" : safe >= 40 ? "stroke-sand-500" : "stroke-clay-500";
  const ink = safe >= 75 ? "text-brand-700" : safe >= 40 ? "text-sand-700" : "text-clay-600";

  return (
    <div
      className={cn("inline-flex flex-col items-center gap-2", className)}
      role="img"
      aria-label={`${label} : ${safe} pour cent`}
    >
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={stroke}
            className="stroke-ink-100"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={cn("dial-arc", arc)}
          />
          {/* 75 % calibration mark, the catalogue's "strong match" threshold. */}
          <line
            x1={size / 2 + radius * Math.cos((135 * Math.PI) / 180)}
            y1={size / 2 + radius * Math.sin((135 * Math.PI) / 180)}
            x2={size / 2 + (radius - stroke - 2) * Math.cos((135 * Math.PI) / 180)}
            y2={size / 2 + (radius - stroke - 2) * Math.sin((135 * Math.PI) / 180)}
            className="stroke-ink-300"
            strokeWidth={1.5}
            strokeLinecap="round"
          />
        </svg>
        <span className="absolute inset-0 grid place-items-center">
          <span className="font-display font-semibold leading-none tracking-tight text-ink-950">
            <span style={{ fontSize: Math.round(size * 0.31) }}>{safe}</span>
            <span className={cn("ml-0.5 font-mono font-medium", ink)} style={{ fontSize: Math.round(size * 0.16) }}>
              %
            </span>
          </span>
        </span>
      </div>
      {showLabel && <p className="label-xs text-center">{label}</p>}
    </div>
  );
}

/* -------------------------------------------------------------- stage track */

const STAGE_ORDER: ApplicationStatus[] = ["RECEIVED", "UNDER_REVIEW", "INTERVIEW", "ACCEPTED"];

const STAGE_SHORT: Record<string, string> = {
  RECEIVED: "Reçue",
  UNDER_REVIEW: "Étude",
  INTERVIEW: "Entretien",
  ACCEPTED: "Acceptée",
};

/**
 * The product is called StageTrack, so the lifecycle gets a drawn rail instead
 * of a status pill alone: four ordered stages, the ones already cleared filled,
 * the current one ringed in sand, and a refusal stamped where it stopped.
 */
export function StageTrack({
  status,
  rejectedFrom,
  tone = "light",
  className,
}: {
  status: ApplicationStatus;
  /** Status the application was in when it was refused, if it was. */
  rejectedFrom?: ApplicationStatus | null;
  /** "dark" is for the pine sidebar and the login cover. */
  tone?: "light" | "dark";
  className?: string;
}) {
  const dark = tone === "dark";
  const rejected = status === "REJECTED";
  const reached = rejected
    ? Math.max(0, STAGE_ORDER.indexOf(rejectedFrom ?? "RECEIVED"))
    : STAGE_ORDER.indexOf(status);

  return (
    <ol className={cn("flex w-full items-start", className)} aria-label="Étapes de la candidature">
      {STAGE_ORDER.map((stage, index) => {
        const done = index < reached || (index === reached && status === "ACCEPTED");
        const current = index === reached && !done;
        const stopped = current && rejected;
        const next = index + 1;

        return (
          <li key={stage} className="relative flex-1">
            {index > 0 && (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute left-0 right-1/2 top-[8px] h-[2px] -translate-y-px",
                  index <= reached
                    ? rejected && index === reached
                      ? "bg-clay-400/50"
                      : dark
                        ? "bg-sand-400/70"
                        : "bg-brand-500"
                    : dark
                      ? "bg-brand-800"
                      : "bg-ink-200",
                )}
              />
            )}
            {index < STAGE_ORDER.length - 1 && (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute left-1/2 right-0 top-[8px] h-[2px] -translate-y-px",
                  next <= reached
                    ? dark
                      ? "bg-sand-400/70"
                      : "bg-brand-500"
                    : dark
                      ? "bg-brand-800"
                      : "bg-ink-200",
                )}
              />
            )}

            <span
              className={cn(
                "relative z-10 mx-auto grid h-[17px] w-[17px] place-items-center rounded-full border-2",
                done &&
                  (dark
                    ? "border-sand-400 bg-sand-400 text-brand-950"
                    : "border-brand-600 bg-brand-600 text-paper-50"),
                current &&
                  !stopped &&
                  (dark
                    ? "border-sand-300 bg-brand-900 text-sand-200 ring-4 ring-brand-800"
                    : "border-sand-500 bg-white text-sand-600 ring-4 ring-sand-100"),
                stopped && "border-clay-500 bg-clay-500 text-paper-50",
                !done &&
                  !current &&
                  (dark ? "border-brand-800 bg-brand-950 text-transparent" : "border-ink-200 bg-white text-transparent"),
              )}
            >
              {done ? (
                <Icon name="check" size={9} strokeWidth={2.6} />
              ) : stopped ? (
                <Icon name="close" size={8} strokeWidth={2.6} />
              ) : (
                <span className="h-1 w-1 rounded-full bg-current" />
              )}
            </span>

            <p
              className={cn(
                "mt-2 truncate px-0.5 text-center font-mono text-[9px] uppercase tracking-[0.03em] sm:text-[10px] sm:tracking-label",
                dark
                  ? done
                    ? "text-sand-200/90"
                    : current
                      ? "text-paper-50"
                      : "text-brand-400/60"
                  : done
                    ? "text-brand-800"
                    : current
                      ? "text-ink-700"
                      : "text-ink-300",
              )}
            >
              {STAGE_SHORT[stage]}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

export function StatTile({
  label,
  value,
  hint,
  tone = "light",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: "light" | "brand" | "sand";
}) {
  return (
    <div
      className={cn(
        "rounded-card border p-4",
        tone === "brand"
          ? "border-brand-800 bg-brand-900 text-paper-50"
          : tone === "sand"
            ? "border-sand-200 bg-sand-50"
            : "border-ink-200 bg-white",
      )}
    >
      <p
        className={cn(
          "font-mono text-2xs uppercase tracking-label",
          tone === "brand" ? "text-brand-300" : "text-ink-400",
        )}
      >
        {label}
      </p>
      <p
        className={cn(
          "stat-num mt-2",
          tone === "brand" && "text-paper-50",
          tone === "sand" && "text-sand-700",
        )}
      >
        {value}
      </p>
      {hint && (
        <p
          className={cn(
            "mt-1 text-xs",
            tone === "brand" ? "text-brand-200/80" : "text-ink-400",
          )}
        >
          {hint}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ headings */

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-ink-200/80 pb-5">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink-950 sm:text-3xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-500">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/* ------------------------------------------------------------------ chrome */

export function ColdStartBanner() {
  const [activeRequests, setActiveRequests] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => subscribeToNetwork(setActiveRequests), []);

  useEffect(() => {
    if (activeRequests === 0) {
      setVisible(false);
      return;
    }
    const timer = setTimeout(() => setVisible(true), 3500);
    return () => clearTimeout(timer);
  }, [activeRequests]);

  if (!visible) return null;

  return (
    <div
      role="status"
      className="border-b border-sand-200 bg-sand-100 px-4 py-2 text-center font-mono text-2xs uppercase tracking-label text-sand-700"
    >
      Le serveur gratuit se réveille — jusqu'à 30 s au premier appel.
    </div>
  );
}
