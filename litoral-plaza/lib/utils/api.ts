/**
 * Padrão de resposta de API/Server Actions (doc 02 §17).
 */

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    fields?: Record<string, string[]>;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export function ok<T>(data: T, meta?: Record<string, unknown>): ApiSuccess<T> {
  return { success: true, data, ...(meta ? { meta } : {}) };
}

export function fail(
  code: string,
  message: string,
  fields?: Record<string, string[]>,
): ApiError {
  return { success: false, error: { code, message, ...(fields ? { fields } : {}) } };
}

/** Códigos de erro reutilizáveis. */
export const ErrorCodes = {
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  VALIDATION: "VALIDATION_ERROR",
  CONFLICT: "CONFLICT",
  INTERNAL: "INTERNAL_ERROR",
  BUSINESS_RULE: "BUSINESS_RULE",
} as const;
