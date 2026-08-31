"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload, Loader2, X, AlertCircle } from "lucide-react";
import { uploadDocument } from "@/actions/documents";
import { documentTypeLabels } from "@/lib/utils/labels";
import type { DocumentType } from "@prisma/client";

const TYPES = Object.keys(documentTypeLabels) as DocumentType[];

export function DocumentUpload({ employees }: { employees: { id: string; name: string }[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      setError(null);
      const res = await uploadDocument(fd);
      if (!res.success) setError(res.error.message);
      else {
        setOpen(false);
        formRef.current?.reset();
        router.refresh();
      }
    });
  };

  if (!open) {
    return (
      <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
        <Upload className="h-4 w-4" /> Enviar documento
      </button>
    );
  }

  return (
    <div className="card w-full p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-medium text-foreground">Enviar documento</p>
        <button type="button" className="btn-ghost h-8 w-8 p-0" onClick={() => setOpen(false)}>
          <X className="h-4 w-4" />
        </button>
      </div>
      <form ref={formRef} onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Colaborador</label>
          <select name="employeeId" className="input" required>
            <option value="">Selecione...</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Tipo</label>
          <select name="type" className="input" defaultValue="OUTRO">
            {TYPES.map((t) => (
              <option key={t} value={t}>{documentTypeLabels[t]}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Nome do documento</label>
          <input name="name" className="input" placeholder="Ex.: ASO admissional" required />
        </div>
        <div>
          <label className="label">Validade (opcional)</label>
          <input name="expiryDate" type="date" className="input" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Arquivo (até 10 MB)</label>
          <input name="file" type="file" className="input py-1.5" required />
        </div>
        {error && (
          <p className="flex items-center gap-1 text-xs text-danger sm:col-span-2">
            <AlertCircle className="h-3.5 w-3.5" /> {error}
          </p>
        )}
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancelar</button>
          <button type="submit" className="btn-primary" disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Enviar
          </button>
        </div>
      </form>
    </div>
  );
}
