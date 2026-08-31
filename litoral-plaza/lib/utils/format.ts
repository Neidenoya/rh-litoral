import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return format(new Date(d), "dd/MM/yyyy", { locale: ptBR });
}

export function formatDateLong(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return format(new Date(d), "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
}

export function formatDateTime(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return format(new Date(d), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
}

export function formatDayMonth(d: Date | string): string {
  return format(new Date(d), "dd/MM", { locale: ptBR });
}

export function fromNow(d: Date | string): string {
  return formatDistanceToNow(new Date(d), { locale: ptBR, addSuffix: true });
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("pt-BR").format(n);
}

export function formatPercent(n: number, digits = 1): string {
  return `${n.toFixed(digits).replace(".", ",")}%`;
}

/** Tempo de empresa em meses → "X anos e Y meses". */
export function monthsToLabel(totalMonths: number): string {
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? "ano" : "anos"}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? "mês" : "meses"}`);
  return parts.join(" e ") || "menos de 1 mês";
}
