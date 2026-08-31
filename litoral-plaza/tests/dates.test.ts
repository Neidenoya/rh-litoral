import { describe, it, expect } from "vitest";
import {
  calculateTenure,
  nextTenureMilestone,
  isTenureMilestoneToday,
  calculateAge,
  isBirthdayOn,
  isBirthdayInMonth,
  nextBirthday,
} from "@/lib/utils/dates";

describe("calculateTenure", () => {
  it("calcula anos e meses completos", () => {
    const t = calculateTenure(new Date("2020-01-15"), new Date("2023-03-15"));
    expect(t.years).toBe(3);
    expect(t.months).toBe(2);
    expect(t.label).toBe("3 anos e 2 meses");
  });

  it("usa singular corretamente", () => {
    const t = calculateTenure(new Date("2022-01-10"), new Date("2023-02-10"));
    expect(t.years).toBe(1);
    expect(t.months).toBe(1);
    expect(t.label).toBe("1 ano e 1 mês");
  });

  it("mostra dias quando há menos de um mês", () => {
    const t = calculateTenure(new Date("2023-03-01"), new Date("2023-03-11"));
    expect(t.years).toBe(0);
    expect(t.label).toBe("10 dias");
  });
});

describe("nextTenureMilestone", () => {
  it("aponta o próximo marco após anos completos", () => {
    const r = nextTenureMilestone(new Date("2020-06-01"), new Date("2023-06-02"));
    expect(r?.milestone).toBe(5);
  });

  it("retorna null depois do último marco (25 anos)", () => {
    const r = nextTenureMilestone(new Date("1990-01-01"), new Date("2023-01-01"));
    expect(r).toBeNull();
  });
});

describe("isTenureMilestoneToday", () => {
  it("reconhece exatamente o dia de um marco", () => {
    expect(isTenureMilestoneToday(new Date("2018-08-31"), new Date("2023-08-31"))).toBe(5);
  });
  it("retorna null quando não é marco", () => {
    expect(isTenureMilestoneToday(new Date("2019-08-31"), new Date("2023-08-31"))).toBeNull();
  });
});

describe("aniversários", () => {
  it("calcula idade", () => {
    expect(calculateAge(new Date("1990-08-31"), new Date("2023-08-31"))).toBe(33);
    expect(calculateAge(new Date("1990-09-01"), new Date("2023-08-31"))).toBe(32);
  });

  it("detecta aniversário no dia (ignora o ano)", () => {
    expect(isBirthdayOn(new Date("1985-08-31"), new Date("2023-08-31"))).toBe(true);
    expect(isBirthdayOn(new Date("1985-08-30"), new Date("2023-08-31"))).toBe(false);
  });

  it("detecta aniversário no mês", () => {
    expect(isBirthdayInMonth(new Date("1985-08-05"), new Date("2023-08-31"))).toBe(true);
    expect(isBirthdayInMonth(new Date("1985-07-05"), new Date("2023-08-31"))).toBe(false);
  });

  it("calcula o próximo aniversário e a idade que fará", () => {
    const r = nextBirthday(new Date("1990-01-10"), new Date("2023-08-31"));
    expect(r.date.getFullYear()).toBe(2024);
    expect(r.turningAge).toBe(34);
  });
});
