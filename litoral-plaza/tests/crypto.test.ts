import { describe, it, expect, beforeAll } from "vitest";
import { encryptField, decryptField, maskCpf, formatCpf } from "@/lib/utils/crypto";

beforeAll(() => {
  // Chave de teste (32 bytes em hex).
  process.env.FIELD_ENCRYPTION_KEY = "a".repeat(64);
});

describe("cifragem de campo (AES-256-GCM)", () => {
  it("cifra e decifra de volta ao valor original", () => {
    const cpf = "12345678909";
    const enc = encryptField(cpf);
    expect(enc).not.toBeNull();
    expect(enc).not.toContain(cpf);
    expect(decryptField(enc)).toBe(cpf);
  });

  it("gera textos cifrados diferentes a cada chamada (IV aleatório)", () => {
    const a = encryptField("mesmo-valor");
    const b = encryptField("mesmo-valor");
    expect(a).not.toBe(b);
    expect(decryptField(a)).toBe("mesmo-valor");
    expect(decryptField(b)).toBe("mesmo-valor");
  });

  it("retorna null para entradas vazias", () => {
    expect(encryptField("")).toBeNull();
    expect(encryptField(null)).toBeNull();
    expect(decryptField(null)).toBeNull();
    expect(decryptField("formato-invalido")).toBeNull();
  });
});

describe("máscara e formatação de CPF", () => {
  it("mascara mantendo apenas o miolo", () => {
    expect(maskCpf("12345678909")).toBe("***.456.789-**");
  });
  it("formata no padrão brasileiro", () => {
    expect(formatCpf("12345678909")).toBe("123.456.789-09");
  });
});
