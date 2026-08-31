import { describe, it, expect } from "vitest";
import {
  computeVacationSummary,
  vacationExpiryStatus,
  countVacationDays,
  validateVacationRequest,
} from "@/lib/utils/vacation";

describe("computeVacationSummary", () => {
  it("calcula dias restantes", () => {
    const s = computeVacationSummary({
      entitledDays: 30,
      usedDays: 10,
      scheduledDays: 5,
      concessiveDeadline: new Date("2025-01-01"),
    });
    expect(s.remaining).toBe(15);
  });

  it("nunca retorna saldo negativo", () => {
    const s = computeVacationSummary({
      entitledDays: 30,
      usedDays: 40,
      scheduledDays: 0,
      concessiveDeadline: new Date("2025-01-01"),
    });
    expect(s.remaining).toBe(0);
  });
});

describe("vacationExpiryStatus", () => {
  const base = { entitledDays: 30, usedDays: 0, scheduledDays: 0 };

  it("marca como vencida quando passou do prazo com saldo", () => {
    const r = vacationExpiryStatus(
      { ...base, concessiveDeadline: new Date("2023-01-01") },
      new Date("2023-06-01"),
    );
    expect(r.isExpired).toBe(true);
  });

  it("marca como a vencer dentro da janela de 90 dias", () => {
    const r = vacationExpiryStatus(
      { ...base, concessiveDeadline: new Date("2023-09-15") },
      new Date("2023-08-31"),
    );
    expect(r.isExpiringSoon).toBe(true);
    expect(r.isExpired).toBe(false);
  });

  it("sem saldo em aberto não vence", () => {
    const r = vacationExpiryStatus(
      { entitledDays: 30, usedDays: 30, scheduledDays: 0, concessiveDeadline: new Date("2020-01-01") },
      new Date("2023-08-31"),
    );
    expect(r.isExpired).toBe(false);
  });
});

describe("countVacationDays", () => {
  it("conta intervalo inclusivo", () => {
    expect(countVacationDays(new Date("2023-03-01"), new Date("2023-03-30"))).toBe(30);
    expect(countVacationDays(new Date("2023-03-01"), new Date("2023-03-01"))).toBe(1);
  });
});

describe("validateVacationRequest", () => {
  it("aceita solicitação válida", () => {
    const errors = validateVacationRequest({
      start: new Date("2023-03-01"),
      end: new Date("2023-03-15"),
      requestedDays: 15,
      availableDays: 30,
    });
    expect(errors).toHaveLength(0);
  });

  it("rejeita saldo insuficiente", () => {
    const errors = validateVacationRequest({
      start: new Date("2023-03-01"),
      end: new Date("2023-03-30"),
      requestedDays: 30,
      availableDays: 10,
    });
    expect(errors.some((e) => e.includes("Saldo insuficiente"))).toBe(true);
  });

  it("rejeita período abaixo do mínimo", () => {
    const errors = validateVacationRequest({
      start: new Date("2023-03-01"),
      end: new Date("2023-03-03"),
      requestedDays: 3,
      availableDays: 30,
    });
    expect(errors.some((e) => e.includes("mínimo"))).toBe(true);
  });
});
