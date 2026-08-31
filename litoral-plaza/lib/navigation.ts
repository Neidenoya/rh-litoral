import type { Module } from "@/lib/permissions/permissions";
import {
  LayoutDashboard,
  Users,
  Network,
  Palmtree,
  Cake,
  CalendarHeart,
  ClipboardCheck,
  Briefcase,
  ArrowLeftRight,
  FileText,
  CalendarDays,
  Bell,
  BarChart3,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  module: Module;
  label: string;
  href: string;
  icon: LucideIcon;
  group: "Visão geral" | "Pessoas" | "Gestão" | "Sistema";
}

/** Menu principal (doc 01 §22 / doc 03 §8), na ordem oficial. */
export const NAV_ITEMS: NavItem[] = [
  { module: "dashboard", label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, group: "Visão geral" },
  { module: "colaboradores", label: "Colaboradores", href: "/colaboradores", icon: Users, group: "Pessoas" },
  { module: "organograma", label: "Organograma", href: "/organograma", icon: Network, group: "Pessoas" },
  { module: "ferias", label: "Férias", href: "/ferias", icon: Palmtree, group: "Pessoas" },
  { module: "aniversariantes", label: "Aniversariantes", href: "/aniversariantes", icon: Cake, group: "Pessoas" },
  { module: "tempo-empresa", label: "Tempo de Empresa", href: "/tempo-de-empresa", icon: CalendarHeart, group: "Pessoas" },
  { module: "experiencia", label: "Experiência", href: "/experiencia", icon: ClipboardCheck, group: "Gestão" },
  { module: "vagas", label: "Vagas", href: "/vagas", icon: Briefcase, group: "Gestão" },
  { module: "movimentacoes", label: "Movimentações", href: "/movimentacoes", icon: ArrowLeftRight, group: "Gestão" },
  { module: "documentos", label: "Documentos", href: "/documentos", icon: FileText, group: "Gestão" },
  { module: "calendario", label: "Calendário", href: "/calendario", icon: CalendarDays, group: "Gestão" },
  { module: "alertas", label: "Alertas", href: "/alertas", icon: Bell, group: "Gestão" },
  { module: "indicadores", label: "Indicadores", href: "/indicadores", icon: BarChart3, group: "Sistema" },
  { module: "administracao", label: "Administração", href: "/administracao", icon: Settings, group: "Sistema" },
];
