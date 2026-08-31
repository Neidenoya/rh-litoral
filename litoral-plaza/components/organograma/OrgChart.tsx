"use client";

import { useMemo, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  type Node,
  type Edge,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Search, ChevronDown, ChevronRight } from "lucide-react";
import { initials } from "@/lib/utils/format";

export interface OrgChartNode {
  id: string;
  fullName: string;
  preferredName: string | null;
  positionName: string;
  areaName: string | null;
  photoUrl: string | null;
  managerId: string | null;
  childrenCount: number;
}

const NODE_W = 220;
const NODE_H = 96;
const H_GAP = 40;
const V_GAP = 80;

type RFData = OrgChartNode & {
  collapsed: boolean;
  dimmed: boolean;
  onToggle: (id: string) => void;
} & Record<string, unknown>;

type EmployeeRFNode = Node<RFData, "employee">;

function EmployeeNode({ data }: NodeProps<EmployeeRFNode>) {
  const d = data;
  return (
    <div
      className={`group relative rounded-2xl border border-border bg-card p-3 shadow-card transition-opacity ${d.dimmed ? "opacity-25" : "opacity-100"}`}
      style={{ width: NODE_W }}
    >
      <Handle type="target" position={Position.Top} className="!bg-brand-400" />
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-100 text-sm font-semibold text-brand-800 dark:bg-brand-900/40 dark:text-brand-200">
          {d.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={d.photoUrl} alt={d.fullName} className="h-full w-full object-cover" />
          ) : (
            initials(d.fullName)
          )}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">{d.preferredName ?? d.fullName}</p>
          <p className="truncate text-xs text-muted-foreground">{d.positionName}</p>
          {d.areaName && <p className="truncate text-[11px] text-muted-foreground/70">{d.areaName}</p>}
        </div>
      </div>

      {d.childrenCount > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            d.onToggle(d.id);
          }}
          className="absolute -bottom-3 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-card hover:text-foreground"
          title={d.collapsed ? "Expandir" : "Recolher"}
        >
          {d.collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      )}
      {d.collapsed && d.childrenCount > 0 && (
        <span className="absolute -bottom-3 left-1/2 ml-4 translate-x-2 rounded-full bg-brand-500 px-1.5 text-[10px] font-bold text-white">
          {d.childrenCount}
        </span>
      )}
      <Handle type="source" position={Position.Bottom} className="!bg-brand-400" />
    </div>
  );
}

const nodeTypes = { employee: EmployeeNode };

interface TreeNode extends OrgChartNode {
  children: TreeNode[];
}

export function OrgChart({ nodes }: { nodes: OrgChartNode[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");

  // Por padrão, recolhe as subárvores a partir do 3º nível (depth >= 2),
  // mostrando presidência → diretorias → gerências para uma visão inicial limpa.
  const [collapsed, setCollapsed] = useState<Set<string>>(() => {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const depthOf = (n: OrgChartNode): number => {
      let d = 0;
      let cur = n;
      const seen = new Set<string>();
      while (cur.managerId && byId.has(cur.managerId) && !seen.has(cur.id)) {
        seen.add(cur.id);
        cur = byId.get(cur.managerId)!;
        d++;
      }
      return d;
    };
    const initial = new Set<string>();
    for (const n of nodes) if (n.childrenCount > 0 && depthOf(n) >= 2) initial.add(n.id);
    return initial;
  });

  const toggle = useCallback((id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  // Monta a árvore.
  const roots = useMemo(() => {
    const map = new Map<string, TreeNode>();
    nodes.forEach((n) => map.set(n.id, { ...n, children: [] }));
    const rs: TreeNode[] = [];
    map.forEach((n) => {
      const parent = n.managerId ? map.get(n.managerId) : undefined;
      if (parent) parent.children.push(n);
      else rs.push(n);
    });
    return rs;
  }, [nodes]);

  const { rfNodes, rfEdges } = useMemo(() => {
    const positioned: Node<RFData>[] = [];
    const edges: Edge[] = [];
    let leafX = 0;
    const q = search.trim().toLowerCase();

    const layout = (node: TreeNode, depth: number): number => {
      const isCollapsed = q ? false : collapsed.has(node.id);
      const visibleChildren = isCollapsed ? [] : node.children;
      let x: number;
      if (visibleChildren.length === 0) {
        x = leafX;
        leafX += NODE_W + H_GAP;
      } else {
        const childXs = visibleChildren.map((c) => layout(c, depth + 1));
        x = (childXs[0] + childXs[childXs.length - 1]) / 2;
      }
      const matches = q
        ? node.fullName.toLowerCase().includes(q) ||
          node.positionName.toLowerCase().includes(q) ||
          (node.areaName ?? "").toLowerCase().includes(q)
        : true;
      positioned.push({
        id: node.id,
        type: "employee",
        position: { x, y: depth * (NODE_H + V_GAP) },
        data: { ...node, collapsed: isCollapsed, dimmed: !matches, onToggle: toggle },
        draggable: false,
      });
      for (const c of visibleChildren) {
        edges.push({
          id: `${node.id}-${c.id}`,
          source: node.id,
          target: c.id,
          type: "smoothstep",
          style: { stroke: "var(--border)", strokeWidth: 2 },
        });
      }
      return x;
    };

    roots.forEach((r) => layout(r, 0));
    return { rfNodes: positioned, rfEdges: edges };
  }, [roots, collapsed, search, toggle]);

  return (
    <div className="relative h-[72vh] overflow-hidden rounded-2xl border border-border bg-card">
      <div className="absolute left-3 top-3 z-10 w-64">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar no organograma..."
            className="input pl-9 shadow-card"
          />
        </div>
      </div>

      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2, maxZoom: 0.9 }}
        minZoom={0.1}
        maxZoom={1.5}
        proOptions={{ hideAttribution: true }}
        onNodeClick={(_, node) => router.push(`/colaboradores/${node.id}`)}
        nodesDraggable={false}
        nodesConnectable={false}
      >
        <Background color="var(--border)" gap={20} />
        <Controls showInteractive={false} />
        <MiniMap
          pannable
          zoomable
          nodeColor="#2563eb"
          maskColor="rgba(15,42,74,0.08)"
          style={{ backgroundColor: "var(--muted)" }}
        />
      </ReactFlow>
    </div>
  );
}
