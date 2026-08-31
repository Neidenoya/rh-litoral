import { describe, it, expect } from "vitest";
import {
  can,
  canAccessModule,
  accessibleModules,
  dataScope,
} from "@/lib/permissions/permissions";

describe("RBAC", () => {
  it("ADMIN pode tudo", () => {
    expect(can("ADMIN", "colaboradores", "delete")).toBe(true);
    expect(can("ADMIN", "administracao", "create")).toBe(true);
  });

  it("RH gerencia pessoas mas não é o único a acessar", () => {
    expect(can("RH", "colaboradores", "create")).toBe(true);
    expect(can("RH", "ferias", "approve")).toBe(true);
  });

  it("DIRETORIA é somente leitura", () => {
    expect(can("DIRETORIA", "colaboradores", "view")).toBe(true);
    expect(can("DIRETORIA", "colaboradores", "edit")).toBe(false);
    expect(can("DIRETORIA", "ferias", "approve")).toBe(false);
  });

  it("GESTOR aprova férias e experiência da equipe", () => {
    expect(can("GESTOR", "ferias", "approve")).toBe(true);
    expect(can("GESTOR", "experiencia", "approve")).toBe(true);
    expect(can("GESTOR", "administracao", "view")).toBe(false);
  });

  it("COLABORADOR só cria a própria solicitação de férias", () => {
    expect(can("COLABORADOR", "ferias", "create")).toBe(true);
    expect(can("COLABORADOR", "colaboradores", "edit")).toBe(false);
    expect(canAccessModule("COLABORADOR", "administracao")).toBe(false);
    expect(canAccessModule("COLABORADOR", "indicadores")).toBe(false);
  });

  it("escopo de dados por perfil", () => {
    expect(dataScope("ADMIN")).toBe("ALL");
    expect(dataScope("RH")).toBe("ALL");
    expect(dataScope("DIRETORIA")).toBe("ALL");
    expect(dataScope("GESTOR")).toBe("TEAM");
    expect(dataScope("COLABORADOR")).toBe("SELF");
  });

  it("menu do ADMIN contém todos os 14 módulos", () => {
    expect(accessibleModules("ADMIN")).toHaveLength(14);
  });

  it("menu do COLABORADOR é restrito", () => {
    const mods = accessibleModules("COLABORADOR");
    expect(mods).toContain("dashboard");
    expect(mods).not.toContain("administracao");
    expect(mods).not.toContain("vagas");
  });
});
