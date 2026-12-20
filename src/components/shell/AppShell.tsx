"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell, MoonStar, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Pause, Play, Plus, RotateCcw, Search, Sparkles, Sun,
} from "lucide-react";
import clsx from "clsx";
import { Avatar, Modal } from "@/components/ui";
import { AddModal } from "@/components/shell/AddModal";
import { PlayerProvider } from "@/features/media/player";
import { ImageViewer } from "@/components/ui/ImageViewer";
import { GROUPS, MOBILE_MAIN, NAV } from "@/components/shell/nav";
import { useAuth, useFocus, useT, useTheme, useUi } from "@/providers";
import { cap } from "@/lib/dates";
import { format } from "date-fns";

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2">
      <span className="grid h-9 w-9 place-items-center rounded-xl text-white" style={{ background: "var(--grad)" }}>
        <Sparkles size={18} />
      </span>
      <span className="text-[22px] font-bold tracking-tight">Plano</span>
    </Link>
  );
}

function FocusChip() {
  const { remaining, running, toggle, reset } = useFocus();
  const { t } = useT();
  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  return (
    <div className="glass-strong hidden items-center gap-2 whitespace-nowrap rounded-2xl py-1.5 pl-3 pr-1.5 text-sm md:flex">
      <span className="tabular-nums font-semibold">{mm}:{ss}</span>
      <span className="text-muted">· {t("focus.label")}</span>
      <button className="icon-btn !h-8 !w-8 !rounded-lg" onClick={toggle} aria-label={running ? "Pause" : "Start"}>
        {running ? <Pause size={14} /> : <Play size={14} />}
      </button>
      {remaining !== 25 * 60 && (
        <button className="icon-btn !h-8 !w-8 !rounded-lg" onClick={reset} aria-label={t("common.cancel")}>
          <RotateCcw size={13} />
        </button>
      )}
    </div>
  );
}

function Header() {
  const { t, locale, setLocale, df } = useT();
  const { resolved, toggle } = useTheme();
  const { profile } = useAuth();
  const { header, openAdd } = useUi();
  const pathname = usePathname();

  const navItem = NAV.find((n) => (n.href === "/" ? pathname === "/" : pathname.startsWith(n.href)));
  const date = cap(format(new Date(), "EEEE, d MMMM", { locale: df }));
  const title = header.title ?? (navItem ? t(navItem.key) : "Plano");
  const subtitle = header.subtitle ?? date;

  return (
    <header className="glass sticky top-3 z-30 flex items-center gap-3 rounded-[26px] px-4 py-3 sm:px-5">
      <div className="flex items-center gap-4">
        <Logo />
        <span className="hidden h-9 w-px bg-line sm:block" />
      </div>
      <div className="hidden min-w-0 flex-1 sm:block sm:flex-none lg:w-[260px]">
        <div className="truncate text-[17px] font-semibold leading-tight">{title}</div>
        <div className="truncate text-sm text-muted">{subtitle}</div>
      </div>

      <label className="relative mx-2 hidden max-w-xl flex-1 lg:block">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
        <input className="field !pl-10" placeholder={t("common.search")} />
      </label>
      <div className="flex-1 lg:hidden" />

      <button className="btn hidden sm:inline-flex" onClick={() => openAdd()}>
        <Plus size={16} /> {t("common.add")}
      </button>
      <FocusChip />
      <div className="segmented !rounded-xl !p-0.5">
        {(["uk", "en"] as const).map((l) => (
          <button key={l} data-on={locale === l} className="!px-3 !py-1 text-[13px]" onClick={() => setLocale(l)}>
            {l === "uk" ? "UA" : "EN"}
          </button>
        ))}
      </div>
      <button className="icon-btn hidden sm:inline-flex" onClick={toggle} aria-label="Theme">
        {resolved === "dark" ? <Sun size={17} /> : <MoonStar size={17} />}
      </button>
      <button className="icon-btn hidden sm:inline-flex" aria-label="Notifications"><Bell size={17} /></button>
      <Link href="/settings" aria-label={t("nav.settings")}>
        <Avatar src={profile?.avatar_url} name={profile?.display_name} size={40} />
      </Link>
    </header>
  );
}

function Sidebar() {
  const pathname = usePathname();
  const { t } = useT();
  const { profile } = useAuth();
  const [mini, setMini] = useState(false);
  useEffect(() => { try { setMini(localStorage.getItem("plano.sidebar") === "mini"); } catch {} }, []);
  const flip = () => setMini((m) => { const n = !m; try { localStorage.setItem("plano.sidebar", n ? "mini" : "full"); } catch {} return n; });
  return (
    <aside className={clsx("glass sticky top-[92px] hidden h-[calc(100vh-108px)] shrink-0 flex-col rounded-[26px] p-3 transition-[width] duration-200 lg:flex", mini ? "w-[76px]" : "w-[250px]")}>
      <nav className="scroll-soft flex-1 space-y-3 overflow-y-auto overflow-x-hidden pr-0.5">
        {GROUPS.map((g, gi) => (
          <div key={gi} className="space-y-1">
            {g.key && !mini && <div className="px-3.5 pb-0.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-faint">{t(g.key)}</div>}
            {g.key && mini && <div className="mx-3 border-t border-line" />}
            {g.items.map((href) => {
              const item = NAV.find((n) => n.href === href);
              if (!item) return null;
              const { key, icon: Icon } = item;
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link key={href} href={href} className={clsx("nav-item", mini && "justify-center !px-0")} data-active={active} title={mini ? t(key) : undefined}>
                  <Icon size={19} strokeWidth={1.9} className="shrink-0" />
                  {!mini && <span className="truncate">{t(key)}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className={clsx("mt-2 flex items-center gap-3 border-t border-line pt-3", mini ? "flex-col" : "px-2")}>
        <Avatar src={profile?.avatar_url} name={profile?.display_name} size={36} />
        {!mini && <span className="flex-1 truncate font-medium">{profile?.display_name || "…"}</span>}
        <button className="icon-btn !h-8 !w-8" onClick={flip} aria-label={mini ? t("nav.expand") : t("nav.collapse")} title={mini ? t("nav.expand") : t("nav.collapse")}>
          {mini ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>
      </div>
    </aside>
  );
}

function MobileNav() {
  const pathname = usePathname();
  const { t } = useT();
  const [more, setMore] = useState(false);
  const main = NAV.filter((n) => MOBILE_MAIN.includes(n.href));
  const rest = NAV.filter((n) => !MOBILE_MAIN.includes(n.href));
  useEffect(() => setMore(false), [pathname]);

  return (
    <>
      <nav className="glass-strong fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex items-center justify-around rounded-3xl px-2 py-2 lg:hidden">
        {main.map(({ href, key, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link key={href} href={href} className={clsx("flex flex-col items-center gap-0.5 rounded-2xl px-3 py-1.5 text-[11px] font-medium", active ? "text-ink" : "text-muted")}
              style={active ? { background: "var(--grad-soft)" } : undefined}>
              <Icon size={20} /> {t(key)}
            </Link>
          );
        })}
        <button onClick={() => setMore(true)} className="flex flex-col items-center gap-0.5 px-3 py-1.5 text-[11px] font-medium text-muted">
          <MoreHorizontal size={20} /> {t("nav.more")}
        </button>
      </nav>
      <Modal open={more} onClose={() => setMore(false)} title={t("nav.more")}>
        <div className="grid grid-cols-3 gap-2">
          {rest.map(({ href, key, icon: Icon }) => (
            <Link key={href} href={href} className="glass flex flex-col items-center gap-1.5 rounded-2xl p-3 text-center text-xs font-medium">
              <Icon size={20} /> {t(key)}
            </Link>
          ))}
        </div>
      </Modal>
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { setHeader } = useUi();
  const pathname = usePathname();

  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);
  useEffect(() => { setHeader({}); }, [pathname, setHeader]);

  if (loading || !user) {
    return <div className="grid min-h-screen place-items-center text-muted"><Sparkles className="animate-pulse" /></div>;
  }
  return (
    <PlayerProvider>
    <div className="mx-auto max-w-[1680px] px-3 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5 lg:pb-6">
      <Header />
      <div className="mt-4 flex items-start gap-5">
        <Sidebar />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
      <MobileNav />
      <AddModal />
      <ImageViewer />
    </div>
    </PlayerProvider>
  );
}
