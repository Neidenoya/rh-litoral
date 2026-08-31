import { describe, it, expect } from "vitest";
import { generateTotpSecret, totp, verifyTotp, otpauthURL } from "@/lib/utils/totp";

describe("TOTP (2FA)", () => {
  it("gera segredo base32 válido", () => {
    const s = generateTotpSecret();
    expect(s).toMatch(/^[A-Z2-7]+$/);
    expect(s.length).toBeGreaterThanOrEqual(30);
  });

  it("verifica o código gerado no mesmo instante", () => {
    const secret = generateTotpSecret();
    const now = Date.now();
    const code = totp(secret, now);
    expect(code).toMatch(/^\d{6}$/);
    expect(verifyTotp(secret, code, now)).toBe(true);
  });

  it("tolera ±1 janela (30s)", () => {
    const secret = generateTotpSecret();
    const now = Date.now();
    const codePrev = totp(secret, now - 30_000);
    const codeNext = totp(secret, now + 30_000);
    expect(verifyTotp(secret, codePrev, now)).toBe(true);
    expect(verifyTotp(secret, codeNext, now)).toBe(true);
  });

  it("rejeita código errado e formatos inválidos", () => {
    const secret = generateTotpSecret();
    expect(verifyTotp(secret, "000000", Date.now())).toBe(false);
    expect(verifyTotp(secret, "abc", Date.now())).toBe(false);
    expect(verifyTotp(secret, "", Date.now())).toBe(false);
  });

  it("vetor de teste RFC 6238 (SHA1, secret ASCII '12345678901234567890')", () => {
    // Segredo "12345678901234567890" em base32 = GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ
    const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
    // T = 59s → código conhecido 287082
    expect(totp(secret, 59_000)).toBe("287082");
  });

  it("gera URI otpauth com issuer", () => {
    const url = otpauthURL("ABC234", "user@x.com");
    expect(url).toContain("otpauth://totp/");
    expect(url).toContain("secret=ABC234");
    expect(url).toContain("issuer=Litoral+Plaza");
  });
});
