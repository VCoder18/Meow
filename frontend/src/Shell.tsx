import { NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";

import { useAuth } from "./auth";
import type { Role } from "./types";
import {
  Avatar,
  BrandMark,
  Button,
  ColdStartBanner,
  FullScreenLoader,
  Icon,
  cn,
  type IconName,
} from "./ui";

export function homeFor(role: Role): string {
  return role === "student" ? "/offers" : "/company";
}

const NAV_ITEMS: Record<
  Role,
  { to: string; label: string; code: string; icon: IconName }[]
> = {
  student: [
    { to: "/offers", label: "Offres de stage", code: "01", icon: "search" },
    { to: "/applications", label: "Mes candidatures", code: "02", icon: "layers" },
    { to: "/profile", label: "Mon profil / CV", code: "03", icon: "user" },
  ],
  company: [
    { to: "/company", label: "Tableau de bord", code: "01", icon: "folder" },
    { to: "/company/offers/new", label: "Publier une offre", code: "02", icon: "building" },
    { to: "/company/profile", label: "Profil entreprise", code: "03", icon: "user" },
  ],
};

const ROLE_LABEL: Record<Role, string> = {
  student: "Étudiant",
  company: "Entreprise",
};

export function HomeRedirect() {
  const { user, ready } = useAuth();
  if (!ready) return <FullScreenLoader />;
  return <Navigate to={user ? homeFor(user.role) : "/login"} replace />;
}

export function Protected({ role }: { role?: Role }) {
  const { user, ready } = useAuth();

  if (!ready) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to={homeFor(user.role)} replace />;

  return (
    <div className="min-h-screen">
      <ColdStartBanner />
      {/*
       * No max-width on the shell itself: the rail must sit against the left
       * edge of the window, not float in a centred box (on a 1920 screen that
       * left a 260px dead band before the navigation). Only the content column
       * is capped, below.
       */}
      <div className="flex min-h-screen flex-col md:flex-row">
        <Sidebar role={user.role} />
        <main className="min-w-0 flex-1 px-4 py-6 pb-16 sm:px-8 md:py-10">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

function Sidebar({ role }: { role: Role }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function signOut() {
    logout();
    navigate("/login");
  }

  return (
    <aside className="no-print shrink-0 border-b border-brand-900 bg-brand-950 md:sticky md:top-0 md:flex md:h-screen md:w-[264px] md:flex-col md:overflow-y-auto md:border-b-0 md:border-r md:border-r-brand-900/60">
      <div className="flex flex-col gap-3 px-4 py-4 md:h-full md:gap-0 md:px-5 md:py-7">
        {/* Brand, plus the sign-out control on small screens. */}
        <div className="flex items-center justify-between gap-3">
          <BrandMark tone="dark" />
          <div className="flex items-center gap-1.5 md:hidden">
            <Avatar name={user?.full_name} size="sm" />
            <Button
              variant="ghost"
              size="sm"
              className="text-brand-200/80 hover:bg-brand-900 hover:text-paper-50"
              onClick={signOut}
            >
              Sortir
            </Button>
          </div>
        </div>

        <div className="hidden md:mt-8 md:block">
          <p className="font-mono text-[10px] uppercase tracking-label text-brand-300/60">
            Dossier ouvert
          </p>
          <p className="mt-2 font-display text-lg font-semibold leading-tight text-paper-50">
            {user?.full_name}
          </p>
          <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-brand-900 px-2 py-0.5 font-mono text-[10px] uppercase tracking-label text-sand-200">
            {ROLE_LABEL[role]}
          </p>
        </div>

        <nav
          aria-label="Navigation principale"
          className="-mx-1 flex flex-row gap-1 overflow-x-auto px-1 py-1 md:mx-0 md:mt-8 md:flex-col md:overflow-visible md:px-0 md:py-0"
        >
          {NAV_ITEMS[role].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/company"}
              className={({ isActive }) =>
                cn(
                  "group flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-sm transition md:shrink",
                  isActive
                    ? "bg-brand-900 text-paper-50 shadow-[inset_2px_0_0_0_theme(colors.sand.300)]"
                    : "text-brand-200/70 hover:bg-brand-900/60 hover:text-paper-50",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    name={item.icon}
                    size={15}
                    className={isActive ? "text-sand-300" : "text-brand-400/70"}
                  />
                  <span className="whitespace-nowrap font-medium">{item.label}</span>
                  <span
                    className={cn(
                      "ml-auto hidden font-mono text-[10px] tracking-label md:block",
                      isActive ? "text-sand-300/80" : "text-brand-500/60",
                    )}
                  >
                    {item.code}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:mt-auto md:block md:pt-8">
          <p className="mb-3 border-t border-brand-900 pt-3 font-mono text-[10px] uppercase tracking-label text-brand-400/50">
            Registre national · 2026
          </p>
          <div className="flex items-center gap-2">
            <Avatar name={user?.full_name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-paper-50">{user?.email}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-brand-200/80 hover:bg-brand-900 hover:text-paper-50"
              onClick={signOut}
            >
              Sortir
            </Button>
          </div>
        </div>
      </div>
    </aside>
  );
}
