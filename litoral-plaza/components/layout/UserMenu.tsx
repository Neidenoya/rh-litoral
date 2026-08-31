"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { LogOut, ChevronDown, ShieldCheck } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { logout } from "@/actions/auth";
import { roleLabels } from "@/lib/utils/labels";
import type { UserRole } from "@prisma/client";

export function UserMenu({
  name,
  email,
  role,
}: {
  name: string;
  email: string;
  role: UserRole;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-xl p-1 pr-2 transition-colors hover:bg-muted"
      >
        <Avatar name={name} size="sm" />
        <span className="hidden text-left sm:block">
          <span className="block max-w-[10rem] truncate text-sm font-medium text-foreground">{name}</span>
          <span className="block text-xs text-muted-foreground">{roleLabels[role]}</span>
        </span>
        <ChevronDown className="h-4 w-4 text-muted-foreground" />
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-60 overflow-hidden rounded-xl border border-border bg-card shadow-card-hover">
          <div className="border-b border-border p-3">
            <p className="truncate text-sm font-medium text-foreground">{name}</p>
            <p className="truncate text-xs text-muted-foreground">{email}</p>
            <p className="mt-1 text-xs text-brand-600 dark:text-brand-300">{roleLabels[role]}</p>
          </div>
          <Link
            href="/seguranca"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-foreground transition-colors hover:bg-muted"
          >
            <ShieldCheck className="h-4 w-4" /> Segurança
          </Link>
          <form action={logout}>
            <button
              type="submit"
              className="flex w-full items-center gap-2 border-t border-border px-3 py-2.5 text-left text-sm text-foreground transition-colors hover:bg-muted"
            >
              <LogOut className="h-4 w-4" /> Sair
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
