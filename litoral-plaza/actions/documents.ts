"use server";

import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertPermission, AuthorizationError } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { AuditService } from "@/lib/services/audit.service";
import { ok, fail, ErrorCodes, type ApiResponse } from "@/lib/utils/api";
import type { DocumentType } from "@prisma/client";

const UPLOADS_DIR = path.resolve(process.cwd(), "uploads");
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

const schema = z.object({
  employeeId: z.string().min(1, "Selecione o colaborador."),
  type: z.enum(["RG", "CPF", "CTPS", "CONTRATO", "ASO", "CERTIFICADO", "DIPLOMA", "COMPROVANTE_RESIDENCIA", "OUTRO"]),
  name: z.string().min(2, "Informe o nome do documento."),
  expiryDate: z.string().optional(),
});

export async function uploadDocument(formData: FormData): Promise<ApiResponse<{ id: string }>> {
  try {
    const user = await assertPermission("documentos", "create");

    const parsed = schema.safeParse({
      employeeId: formData.get("employeeId"),
      type: formData.get("type"),
      name: formData.get("name"),
      expiryDate: formData.get("expiryDate") || undefined,
    });
    if (!parsed.success) return fail(ErrorCodes.VALIDATION, parsed.error.issues[0].message);

    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) return fail(ErrorCodes.VALIDATION, "Selecione um arquivo.");
    if (file.size > MAX_BYTES) return fail(ErrorCodes.VALIDATION, "Arquivo maior que 10 MB.");

    const employee = await prisma.employee.findUnique({
      where: { id: parsed.data.employeeId },
      select: { employeeNumber: true },
    });
    if (!employee) return fail(ErrorCodes.NOT_FOUND, "Colaborador não encontrado.");

    const ext = path.extname(file.name).slice(0, 10).replace(/[^a-zA-Z0-9.]/g, "") || ".bin";
    const storageKey = `${employee.employeeNumber}/${crypto.randomUUID()}${ext}`;
    const dest = path.join(UPLOADS_DIR, storageKey);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, Buffer.from(await file.arrayBuffer()));

    const doc = await prisma.employeeDocument.create({
      data: {
        employeeId: parsed.data.employeeId,
        type: parsed.data.type as DocumentType,
        name: parsed.data.name,
        fileName: file.name,
        storageKey,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        expiryDate: parsed.data.expiryDate ? new Date(parsed.data.expiryDate) : null,
      },
    });

    await AuditService.record({
      userId: user.id,
      userEmail: user.email,
      action: "UPLOAD",
      entity: "EmployeeDocument",
      entityId: doc.id,
    });

    revalidatePath("/documentos");
    revalidatePath(`/colaboradores/${parsed.data.employeeId}`);
    return ok({ id: doc.id });
  } catch (e) {
    if (e instanceof AuthorizationError) return fail(ErrorCodes.FORBIDDEN, e.message);
    return fail(ErrorCodes.INTERNAL, e instanceof Error ? e.message : "Erro ao enviar documento.");
  }
}
