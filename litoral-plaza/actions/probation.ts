"use server";

import { revalidatePath } from "next/cache";
import { assertPermission, AuthorizationError } from "@/lib/auth/session";
import { ProbationService } from "@/lib/services/probation.service";
import { ok, fail, ErrorCodes, type ApiResponse } from "@/lib/utils/api";
import type { ProbationDecision } from "@prisma/client";

export async function decideProbation(id: string, decision: ProbationDecision): Promise<ApiResponse<null>> {
  try {
    const user = await assertPermission("experiencia", "approve");
    await ProbationService.decide(user, id, decision);
    revalidatePath("/experiencia");
    revalidatePath("/colaboradores");
    return ok(null);
  } catch (e) {
    if (e instanceof AuthorizationError) return fail(ErrorCodes.FORBIDDEN, e.message);
    return fail(ErrorCodes.BUSINESS_RULE, e instanceof Error ? e.message : "Erro ao registrar a decisão.");
  }
}
