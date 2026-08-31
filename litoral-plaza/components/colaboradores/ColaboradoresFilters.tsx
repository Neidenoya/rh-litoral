"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, useEffect, useTransition } from "react";
import { Search, X } from "lucide-react";

interface Option {
  id: string;
  name: string;
}

export function ColaboradoresFilters({
  departments,
  areas,
  positions,
}: {
  departments: Option[];
  areas: Option[];
  positions: Option[];
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [, startTransition] = useTransition();
  const [search, setSearch] = useState(params.get("search") ?? "");

  const setParam = useCallback(
    (key: string, value: string) => {
      const next = new URLSearchParams(params.toString());
      if (value) next.set(key, value);
      else next.delete(key);
      next.delete("page"); // volta à primeira página ao filtrar
      startTransition(() => router.push(`/colaboradores?${next.toString()}`));
    },
    [params, router],
  );

  // Debounce da busca por texto.
  useEffect(() => {
    const current = params.get("search") ?? "";
    if (search === current) return;
    const t = setTimeout(() => setParam("search", search), 350);
    return () => clearTimeout(t);
  }, [search, params, setParam]);

  const hasFilters =
    params.get("search") || params.get("departmentId") || params.get("areaId") || params.get("positionId") || params.get("status");

  const selectClass = "input h-10 py-0 sm:w-auto";

  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="relative flex-1 sm:min-w-[240px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome, matrícula ou e-mail..."
          className="input pl-9"
        />
      </div>

      <select className={selectClass} value={params.get("departmentId") ?? ""} onChange={(e) => setParam("departmentId", e.target.value)}>
        <option value="">Todos os departamentos</option>
        {departments.map((d) => (
          <option key={d.id} value={d.id}>{d.name}</option>
        ))}
      </select>

      <select className={selectClass} value={params.get("areaId") ?? ""} onChange={(e) => setParam("areaId", e.target.value)}>
        <option value="">Todas as áreas</option>
        {areas.map((a) => (
          <option key={a.id} value={a.id}>{a.name}</option>
        ))}
      </select>

      <select className={selectClass} value={params.get("positionId") ?? ""} onChange={(e) => setParam("positionId", e.target.value)}>
        <option value="">Todos os cargos</option>
        {positions.map((p) => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </select>

      <select className={selectClass} value={params.get("status") ?? ""} onChange={(e) => setParam("status", e.target.value)}>
        <option value="">Todas as situações</option>
        <option value="ATIVO">Ativo</option>
        <option value="EXPERIENCIA">Experiência</option>
        <option value="AFASTADO">Afastado</option>
        <option value="DESLIGADO">Desligado</option>
      </select>

      {hasFilters && (
        <button
          type="button"
          className="btn-ghost h-10"
          onClick={() => {
            setSearch("");
            startTransition(() => router.push("/colaboradores"));
          }}
        >
          <X className="h-4 w-4" /> Limpar
        </button>
      )}
    </div>
  );
}
