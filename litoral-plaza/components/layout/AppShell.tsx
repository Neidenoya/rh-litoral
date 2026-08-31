"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Menu, X, Bell } from "lucide-react";
import { NAV_ITEMS } from "@/lib/navigation";
import type { Module } from "@/lib/permissions/permissions";
import type { UserRole } from "@prisma/client";
import { cn } from "@/lib/utils/cn";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "./UserMenu";

const GROUP_ORDER = ["Visão geral", "Pessoas", "Gestão", "Sistema"] as const;

export function AppShell({
  user,
  allowedModules,
  alertCount,
  children,
}: {
  user: { name: string; email: string; role: UserRole };
  allowedModules: Module[];
  alertCount: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const items = NAV_ITEMS.filter((i) => allowedModules.includes(i.module));
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  const nav = (
    <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-4">
      {GROUP_ORDER.map((group) => {
        const groupItems = items.filter((i) => i.group === group);
        if (!groupItems.length) return null;
        return (
          <div key={group}>
            <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground/70">
              {group}
            </p>
            <ul className="space-y-1">
              {groupItems.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <li key={item.module}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-brand-500 text-white shadow-card"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      <Icon className="h-[18px] w-[18px] shrink-0" />
                      <span className="truncate">{item.label}</span>
                      {item.module === "alertas" && alertCount > 0 && (
                        <span
                          className={cn(
                            "ml-auto rounded-full px-1.5 py-0.5 text-xs font-semibold",
                            active ? "bg-white/20 text-white" : "bg-danger/10 text-danger",
                          )}
                        >
                          {alertCount}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  const brand = (
    <Link href="/dashboard" className="flex items-center gap-3 px-5 py-4">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-900 text-white">
        <Building2 className="h-5 w-5" />
      </span>
      <div className="leading-tight">
        <p className="font-heading text-sm font-bold text-foreground">Litoral Plaza</p>
        <p className="text-xs text-muted-foreground">Gestão de Pessoas</p>
      </div>
    </Link>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-card lg:flex">
        {brand}
        {nav}
      </aside>

      {/* Drawer mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col border-r border-border bg-card">
            <div className="flex items-center justify-between">
              {brand}
              <button className="btn-ghost mr-2 h-9 w-9 p-0" onClick={() => setMobileOpen(false)} aria-label="Fechar menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            {nav}
          </aside>
        </div>
      )}

      {/* Conteúdo */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-border bg-card/80 px-4 backdrop-blur sm:px-6">
          <button
            className="btn-ghost h-9 w-9 p-0 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex-1" />
          <Link
            href="/alertas"
            className="relative flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Alertas"
            title="Alertas"
          >
            <Bell className="h-5 w-5" />
            {alertCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                {alertCount > 99 ? "99+" : alertCount}
              </span>
            )}
          </Link>
          <ThemeToggle />
          <div className="mx-1 h-6 w-px bg-border" />
          <UserMenu name={user.name} email={user.email} role={user.role} />
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
