import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { EmployeeService } from "@/lib/services/employee.service";
import { AuditService } from "@/lib/services/audit.service";

const UPLOADS_DIR = path.resolve(process.cwd(), "uploads");

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Não autenticado." } }, { status: 401 });

  const { id } = await params;
  const doc = await prisma.employeeDocument.findUnique({ where: { id } });
  if (!doc) return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Documento não encontrado." } }, { status: 404 });

  // Permissão: precisa poder ver o colaborador dono do documento.
  const canView = await EmployeeService.canView(user, doc.employeeId);
  if (!canView) {
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Sem permissão." } }, { status: 403 });
  }

  // Resolve o caminho e impede path traversal.
  const filePath = path.resolve(UPLOADS_DIR, doc.storageKey);
  if (!filePath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(filePath)) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Arquivo indisponível no armazenamento." } },
      { status: 404 },
    );
  }

  await AuditService.record({
    userId: user.id,
    userEmail: user.email,
    action: "DOWNLOAD",
    entity: "EmployeeDocument",
    entityId: doc.id,
  });

  const file = fs.readFileSync(filePath);
  return new NextResponse(new Uint8Array(file), {
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Disposition": `attachment; filename="${encodeURIComponent(doc.fileName)}"`,
      "Content-Length": String(doc.sizeBytes),
    },
  });
}
