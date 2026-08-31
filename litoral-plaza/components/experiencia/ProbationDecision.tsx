"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Check, RefreshCcw, X } from "lucide-react";
import { decideProbation } from "@/actions/probation";
import type { ProbationDecision as Decision } from "@prisma/client";

export function ProbationDecisionButtons({ id }: { id: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (decision: Decision) =>
    start(async () => {
      setError(null);
      const res = await decideProbation(id, decision);
      if (!res.success) setError(res.error.message);
      else router.refresh();
    });

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className="btn bg-success px-3 text-xs text-white hover:opacity-90" disabled={pending} onClick={() => run("EFETIVAR")}>
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Efetivar
        </button>
        <button type="button" className="btn bg-warning px-3 text-xs text-white hover:opacity-90" disabled={pending} onClick={() => run("PRORROGAR")}>
          <RefreshCcw className="h-3.5 w-3.5" /> Prorrogar
        </button>
        <button type="button" className="btn bg-danger px-3 text-xs text-white hover:opacity-90" disabled={pending} onClick={() => run("DESLIGAR")}>
          <X className="h-3.5 w-3.5" /> Desligar
        </button>
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
