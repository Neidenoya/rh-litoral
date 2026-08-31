/**
 * Limitador de taxa em memória (janela deslizante) para proteger o login
 * contra tentativas por força bruta. Conta apenas FALHAS; um acesso
 * bem-sucedido zera o contador.
 *
 * Observação: o estado é por processo. Em cluster com várias instâncias,
 * troque por um backend compartilhado (ex.: Redis). Para uma instância única
 * (implantação típica em servidor próprio) é suficiente.
 */

interface Entry {
  count: number;
  resetAt: number;
}

const store = new Map<string, Entry>();

export interface RateStatus {
  limited: boolean;
  retryAfterSeconds: number;
}

/** Verifica se a chave estourou o limite (sem registrar tentativa). */
export function checkRateLimit(key: string, limit = 5): RateStatus {
  const entry = store.get(key);
  const now = Date.now();
  if (!entry || entry.resetAt <= now) return { limited: false, retryAfterSeconds: 0 };
  if (entry.count >= limit) {
    return { limited: true, retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { limited: false, retryAfterSeconds: 0 };
}

/** Registra uma falha para a chave. */
export function recordFailure(key: string, windowMs = 15 * 60_000): void {
  const now = Date.now();
  const entry = store.get(key);
  if (!entry || entry.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
  } else {
    entry.count += 1;
  }
}

/** Zera o contador de uma chave (após sucesso). */
export function resetRateLimit(key: string): void {
  store.delete(key);
}

// Limpeza periódica de entradas expiradas.
if (typeof setInterval !== "undefined") {
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [k, v] of store) if (v.resetAt <= now) store.delete(k);
  }, 5 * 60_000);
  (timer as unknown as { unref?: () => void }).unref?.();
}
