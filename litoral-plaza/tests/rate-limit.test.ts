import { describe, it, expect } from "vitest";
import { checkRateLimit, recordFailure, resetRateLimit } from "@/lib/utils/rate-limit";

describe("rate limit de login", () => {
  it("libera enquanto abaixo do limite e bloqueia ao atingir", () => {
    const key = `test:${Math.random()}`;
    for (let i = 0; i < 5; i++) {
      expect(checkRateLimit(key, 5).limited).toBe(false);
      recordFailure(key);
    }
    const status = checkRateLimit(key, 5);
    expect(status.limited).toBe(true);
    expect(status.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("reset libera novamente", () => {
    const key = `test:${Math.random()}`;
    for (let i = 0; i < 5; i++) recordFailure(key);
    expect(checkRateLimit(key, 5).limited).toBe(true);
    resetRateLimit(key);
    expect(checkRateLimit(key, 5).limited).toBe(false);
  });
});
