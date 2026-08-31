import crypto from "node:crypto";

/**
 * Cifragem de dados sensíveis em repouso (ex.: CPF), conforme LGPD.
 *
 * Algoritmo: AES-256-GCM (cifragem autenticada).
 * Formato armazenado: "iv:authTag:ciphertext" (todos em base64).
 *
 * A chave vem de FIELD_ENCRYPTION_KEY (32 bytes em hexadecimal = 64 chars).
 */

const ALGORITHM = "aes-256-gcm";

function getKey(): Buffer | null {
  const hex = process.env.FIELD_ENCRYPTION_KEY;
  if (!hex || hex.length !== 64 || !/^[0-9a-fA-F]+$/.test(hex)) {
    return null;
  }
  return Buffer.from(hex, "hex");
}

/**
 * Cifra um texto claro. Retorna null se a entrada for vazia.
 * Lança erro se a chave não estiver configurada corretamente.
 */
export function encryptField(plainText: string | null | undefined): string | null {
  if (plainText == null || plainText === "") return null;
  const key = getKey();
  if (!key) {
    throw new Error(
      "FIELD_ENCRYPTION_KEY ausente ou inválida (esperado 64 caracteres hexadecimais).",
    );
  }
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return [
    iv.toString("base64"),
    authTag.toString("base64"),
    encrypted.toString("base64"),
  ].join(":");
}

/**
 * Decifra um valor produzido por encryptField. Retorna null em caso de
 * entrada vazia ou formato inválido.
 */
export function decryptField(stored: string | null | undefined): string | null {
  if (stored == null || stored === "") return null;
  const key = getKey();
  if (!key) return null;
  const parts = stored.split(":");
  if (parts.length !== 3) return null;
  try {
    const [ivB64, tagB64, dataB64] = parts;
    const iv = Buffer.from(ivB64, "base64");
    const authTag = Buffer.from(tagB64, "base64");
    const data = Buffer.from(dataB64, "base64");
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([
      decipher.update(data),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}

/**
 * Máscara de CPF para exibição parcial (LGPD — minimização).
 * Ex.: "123.456.789-09" -> "***.456.789-**"
 */
export function maskCpf(cpf: string | null | undefined): string | null {
  if (!cpf) return null;
  const digits = cpf.replace(/\D/g, "");
  if (digits.length !== 11) return "***";
  return `***.${digits.slice(3, 6)}.${digits.slice(6, 9)}-**`;
}

/** Formata um CPF (11 dígitos) no padrão brasileiro. */
export function formatCpf(cpf: string | null | undefined): string | null {
  if (!cpf) return null;
  const d = cpf.replace(/\D/g, "");
  if (d.length !== 11) return cpf;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}
