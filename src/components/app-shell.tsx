"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BellRing, BookOpenText, Stethoscope, FileText, House, LineChart, LogOut, Menu, Moon, Plus, Sparkles, Sun, UserRound, NotebookPen,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { logoutAction } from "@/actions/auth";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Beranda", icon: House },
  { href: "/catat", label: "Catat", icon: NotebookPen },
  { href: "/tren", label: "Tren", icon: LineChart },
  { href: "/coach", label: "Coach AI", icon: Sparkles },
  { href: "/pengingat", label: "Pengingat", icon: BellRing },
  { href: "/info", label: "Info Sehat", icon: BookOpenText },
  { href: "/laporan", label: "Laporan", icon: FileText },
  { href: "/profil", label: "Profil", icon: UserRound },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function ThemeToggle({ className }: { className?: string }) {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try { localStorage.setItem("tt-theme", next ? "dark" : "light"); } catch {}
  };
  return (
    <button type="button" onClick={toggle} className={cn("flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground", className)}>
      {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
      {dark ? "Mode terang" : "Mode gelap"}
    </button>
  );
}

export function AppShell({ userName, isAdmin = false, pendingCount = 0, children }: { userName: string; isAdmin?: boolean; pendingCount?: number; children: React.ReactNode }) {
  const pathname = usePathname();
  const nav = isAdmin ? [...NAV, { href: "/admin", label: "Panel Perawat", icon: Stethoscope }] : NAV;
  const [moreOpen, setMoreOpen] = useState(false);
  useEffect(() => setMoreOpen(false), [pathname]);
  const initials = userName.split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="min-h-dvh lg:flex">
      {/* Sidebar desktop */}
      <aside className="no-print sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col border-r border-border/70 bg-card px-4 py-6 lg:flex">
        <Link href="/" className="px-2"><Logo /></Link>
        <Link href="/catat" className="mt-7 flex h-12 items-center justify-center gap-2 rounded-full bg-heart font-semibold text-white shadow-lg shadow-rose-500/25 transition active:scale-[.97]">
          <Plus className="size-5" /> Catat sekarang
        </Link>
        <nav className="mt-6 flex flex-1 flex-col gap-1">
          {nav.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link key={item.href} href={item.href}
                className={cn("flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[15px] font-medium transition",
                  active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground")}>
                <item.icon className={cn("size-5", active && "text-primary")} />
                {item.label}
                {item.href === "/coach" && <span className="ml-auto rounded-full bg-ai-soft px-2 py-0.5 text-[10px] font-bold text-ai">AI</span>}
                {item.href === "/admin" && pendingCount > 0 && <PendingBadge n={pendingCount} />}
              </Link>
            );
          })}
        </nav>
        <ThemeToggle />
        <div className="mt-2 flex items-center gap-3 rounded-2xl border border-border/70 p-3">
          <div className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{initials}</div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{userName}</div>
            <Link href="/profil" className="text-xs text-muted-foreground hover:text-primary">Lihat profil</Link>
          </div>
          <form action={logoutAction}>
            <button type="submit" aria-label="Keluar" className="rounded-full p-2 text-muted-foreground hover:bg-secondary hover:text-destructive"><LogOut className="size-4" /></button>
          </form>
        </div>
      </aside>

      {/* Konten */}
      <div className="min-w-0 flex-1">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-border/60 bg-background/85 px-4 py-3 backdrop-blur-lg lg:hidden">
          <Link href="/"><Logo /></Link>
          <Link href="/profil" className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{initials}</Link>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-5 md:px-6 lg:px-8 lg:pb-12 lg:pt-8">{children}</main>
      </div>

      {/* Bottom nav mobile */}
      <nav className="no-print fixed inset-x-3 bottom-3 z-40 lg:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="relative grid grid-cols-5 items-center rounded-3xl border border-border/70 bg-card/90 px-1 py-1.5 shadow-xl shadow-slate-900/10 backdrop-blur-xl">
          {[NAV[0], NAV[2]].map((item) => <BottomItem key={item.href} {...item} active={isActive(pathname, item.href)} />)}
          <div className="flex justify-center">
            <Link href="/catat" aria-label="Catat"
              className={cn("-mt-8 flex size-16 items-center justify-center rounded-full bg-heart text-white shadow-lg shadow-rose-500/40 ring-4 ring-background transition active:scale-95",
                isActive(pathname, "/catat") && "ring-heart/20")}>
              <Plus className="size-7" strokeWidth={2.5} />
            </Link>
          </div>
          <BottomItem {...NAV[3]} active={isActive(pathname, "/coach")} />
          <button type="button" onClick={() => setMoreOpen(true)}
            className={cn("flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold",
              ["/pengingat", "/info", "/laporan", "/profil", "/admin"].some((h) => isActive(pathname, h)) ? "text-primary" : "text-muted-foreground")}>
            <span className="relative">
              <Menu className="size-[22px]" />
              {isAdmin && pendingCount > 0 && <span className="absolute -right-1.5 -top-1 size-2.5 rounded-full bg-heart ring-2 ring-card" />}
            </span>
            Lainnya
          </button>
        </div>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl pb-10">
          <SheetHeader><SheetTitle className="text-left">Menu lainnya</SheetTitle></SheetHeader>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {nav.slice(4).map((item) => (
              <Link key={item.href} href={item.href}
                className={cn("flex items-center gap-3 rounded-2xl border border-border/70 p-4 font-semibold transition active:scale-[.98]",
                  isActive(pathname, item.href) && "border-primary bg-accent text-accent-foreground")}>
                <span className="icon-tile bg-accent text-primary"><item.icon className="size-5" /></span>
                {item.label}
                {item.href === "/admin" && pendingCount > 0 && <PendingBadge n={pendingCount} />}
              </Link>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between">
            <ThemeToggle />
            <form action={logoutAction}>
              <button type="submit" className="flex items-center gap-2 rounded-2xl px-3 py-2.5 text-sm font-semibold text-destructive hover:bg-destructive/10">
                <LogOut className="size-5" /> Keluar
              </button>
            </form>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function BottomItem({ href, label, icon: Icon, active }: { href: string; label: string; icon: React.ElementType; active: boolean }) {
  return (
    <Link href={href} className={cn("flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold transition", active ? "text-primary" : "text-muted-foreground")}>
      <Icon className="size-[22px]" strokeWidth={active ? 2.4 : 2} />
      {label}
    </Link>
  );
}

function PendingBadge({ n }: { n: number }) {
  return (
    <span title={`${n} pendaftar menunggu persetujuan`} className="ml-auto rounded-full bg-heart px-2 py-0.5 text-[10px] font-bold text-white">{n}</span>
  );
}
