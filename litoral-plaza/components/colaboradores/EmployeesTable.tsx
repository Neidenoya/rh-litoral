"use client";

import { useRouter } from "next/navigation";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
  type SortingState,
} from "@tanstack/react-table";
import { useState } from "react";
import { ChevronsUpDown, ChevronUp, ChevronDown } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { employeeStatusLabels, employeeStatusTone } from "@/lib/utils/labels";
import type { EmployeeStatus } from "@prisma/client";

export interface EmployeeRow {
  id: string;
  fullName: string;
  preferredName: string | null;
  employeeNumber: string;
  positionName: string;
  departmentName: string | null;
  areaName: string | null;
  managerName: string | null;
  photoUrl: string | null;
  status: EmployeeStatus;
}

const col = createColumnHelper<EmployeeRow>();

const columns = [
  col.accessor("fullName", {
    header: "Colaborador",
    cell: (c) => {
      const r = c.row.original;
      return (
        <div className="flex items-center gap-3">
          <Avatar name={r.fullName} src={r.photoUrl} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-medium text-foreground">{r.preferredName ?? r.fullName}</p>
            <p className="truncate text-xs text-muted-foreground">Matrícula {r.employeeNumber}</p>
          </div>
        </div>
      );
    },
  }),
  col.accessor("positionName", { header: "Cargo", cell: (c) => c.getValue() }),
  col.accessor("areaName", {
    header: "Área / Departamento",
    cell: (c) => c.row.original.areaName ?? c.row.original.departmentName ?? "—",
  }),
  col.accessor("managerName", { header: "Gestor", cell: (c) => c.getValue() ?? "—" }),
  col.accessor("status", {
    header: "Situação",
    cell: (c) => (
      <Badge tone={employeeStatusTone[c.getValue()]}>{employeeStatusLabels[c.getValue()]}</Badge>
    ),
  }),
];

export function EmployeesTable({ data }: { data: EmployeeRow[] }) {
  const router = useRouter();
  const [sorting, setSorting] = useState<SortingState>([]);

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="card overflow-hidden p-0">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-border bg-muted/40">
                {hg.headers.map((header) => (
                  <th key={header.id} className="px-4 py-3 text-left font-semibold text-muted-foreground">
                    {header.isPlaceholder ? null : (
                      <button
                        className="inline-flex items-center gap-1 hover:text-foreground"
                        onClick={header.column.getToggleSortingHandler()}
                        type="button"
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {{
                          asc: <ChevronUp className="h-3.5 w-3.5" />,
                          desc: <ChevronDown className="h-3.5 w-3.5" />,
                        }[header.column.getIsSorted() as string] ?? (
                          <ChevronsUpDown className="h-3.5 w-3.5 opacity-40" />
                        )}
                      </button>
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                onClick={() => router.push(`/colaboradores/${row.original.id}`)}
                className="cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-muted/40"
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3 text-foreground">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
