/**
 * Seed de demonstração — LITORAL PLAZA (Gestão Integrada de Pessoas).
 *
 * Cria uma base fictícia porém realista para a administração de um shopping
 * center: empresa, estrutura organizacional, ~50 colaboradores com hierarquia,
 * férias, experiência, vagas, documentos, movimentações, usuários (um por
 * perfil) e alertas gerados a partir dos dados.
 *
 * Decisão de negócio (documentada): por não haver dados reais no momento,
 * adotou-se o cenário fictício "Litoral Plaza Shopping Center". Todos os dados
 * são de demonstração e devem ser substituídos antes do uso em produção.
 */
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaClient, type Prisma } from "@prisma/client";
import { encryptField } from "../lib/utils/crypto";
import { AlertService } from "../lib/services/alert.service";

// Carrega variáveis do .env (quando executado fora do `prisma db seed`).
loadDotEnv();

const prisma = new PrismaClient();

const DEMO_PASSWORD = "Litoral@2026";
const NOW = new Date();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function loadDotEnv() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^\s*([\w.]+)\s*=\s*(.*)?\s*$/);
    if (!m) continue;
    const key = m[1];
    let val = (m[2] ?? "").trim();
    if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
    if (!(key in process.env)) process.env[key] = val;
  }
}

/** Gera um CPF válido e determinístico a partir de um índice. */
function genCpf(index: number): string {
  const base = String(10000000000 + index * 7654321).slice(0, 9).padStart(9, "0");
  const digits = base.split("").map(Number);
  const dv = (arr: number[], start: number) => {
    let sum = 0;
    for (let i = 0; i < arr.length; i++) sum += arr[i] * (start - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  const d1 = dv(digits, 10);
  const d2 = dv([...digits, d1], 11);
  return [...digits, d1, d2].join("");
}

const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86400000);
const yearsAgo = (y: number, month = 0, day = 15) =>
  new Date(NOW.getFullYear() - y, month, day);
const dateAt = (year: number, month: number, day: number) => new Date(year, month - 1, day);

async function main() {
  console.log("🌱 Limpando base...");
  // Ordem respeita as chaves estrangeiras.
  await prisma.auditLog.deleteMany();
  await prisma.alert.deleteMany();
  await prisma.vacationApprovalHistory.deleteMany();
  await prisma.vacationRequest.deleteMany();
  await prisma.vacationBalance.deleteMany();
  await prisma.employeeDocument.deleteMany();
  await prisma.probationPeriod.deleteMany();
  await prisma.employeeMovement.deleteMany();
  await prisma.jobVacancy.deleteMany();
  await prisma.user.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.costCenter.deleteMany();
  await prisma.area.deleteMany();
  await prisma.department.deleteMany();
  await prisma.position.deleteMany();
  await prisma.unit.deleteMany();
  await prisma.company.deleteMany();

  // -------------------------------------------------------------------------
  // Empresa e estrutura
  // -------------------------------------------------------------------------
  console.log("🏢 Criando empresa e estrutura organizacional...");
  const company = await prisma.company.create({
    data: {
      name: "Litoral Plaza Shopping Center",
      legalName: "Litoral Plaza Administração de Shopping Ltda.",
      cnpj: "12.345.678/0001-90",
      code: "LP",
    },
  });

  const unitShopping = await prisma.unit.create({
    data: { name: "Shopping Litoral Plaza", code: "LP-SHOP", city: "Santos", state: "SP", companyId: company.id },
  });
  const unitSede = await prisma.unit.create({
    data: { name: "Sede Administrativa", code: "LP-ADM", city: "Santos", state: "SP", companyId: company.id },
  });

  const deptData = [
    { key: "DIR", name: "Diretoria", code: "DIR", areas: [] as string[] },
    { key: "RH", name: "Recursos Humanos", code: "RH", areas: ["Recrutamento & Seleção", "Departamento Pessoal"] },
    { key: "FIN", name: "Financeiro", code: "FIN", areas: ["Contas a Pagar", "Contas a Receber", "Controladoria"] },
    { key: "JUR", name: "Jurídico", code: "JUR", areas: ["Contratos", "Contencioso"] },
    { key: "MKT", name: "Marketing", code: "MKT", areas: ["Eventos", "Comunicação"] },
    { key: "OPS", name: "Operações", code: "OPS", areas: ["Segurança", "Limpeza & Conservação", "Manutenção", "Estacionamento"] },
    { key: "COM", name: "Comercial", code: "COM", areas: ["Locação", "Relacionamento com Lojistas"] },
    { key: "TI", name: "Tecnologia da Informação", code: "TI", areas: ["Infraestrutura", "Sistemas"] },
  ];

  const departments: Record<string, string> = {};
  const areas: Record<string, string> = {}; // "DEPTKEY:Area name" -> id
  let areaSeq = 0;
  for (const d of deptData) {
    const dep = await prisma.department.create({
      data: { name: d.name, code: d.code, companyId: company.id },
    });
    departments[d.key] = dep.id;
    for (const a of d.areas) {
      areaSeq++;
      const ar = await prisma.area.create({
        data: { name: a, code: `${d.code}-A${areaSeq}`, departmentId: dep.id },
      });
      areas[`${d.key}:${a}`] = ar.id;
    }
  }

  const posData = [
    { key: "PRES", name: "Diretor(a) Presidente", level: 0 },
    { key: "DIR", name: "Diretor(a)", level: 1 },
    { key: "GER", name: "Gerente", level: 2 },
    { key: "COORD", name: "Coordenador(a)", level: 3 },
    { key: "ANAS", name: "Analista Sênior", level: 4 },
    { key: "ANA", name: "Analista", level: 5 },
    { key: "ASSIST", name: "Assistente", level: 6 },
    { key: "AUX", name: "Auxiliar", level: 7 },
    { key: "OPER", name: "Operador(a)", level: 7 },
    { key: "ESTAG", name: "Estagiário(a)", level: 8 },
  ];
  const positions: Record<string, string> = {};
  for (const p of posData) {
    const pos = await prisma.position.create({
      data: { name: p.name, code: p.key, level: p.level, companyId: company.id },
    });
    positions[p.key] = pos.id;
  }

  const costCenters: Record<string, string> = {};
  for (const d of deptData) {
    const cc = await prisma.costCenter.create({
      data: { name: `CC ${d.name}`, code: `CC-${d.code}`, companyId: company.id },
    });
    costCenters[d.key] = cc.id;
  }

  // -------------------------------------------------------------------------
  // Colaboradores (hierarquia por "key")
  // -------------------------------------------------------------------------
  console.log("👥 Criando colaboradores...");

  interface Seed {
    key: string;
    first: string;
    last: string;
    pos: string;
    dept: string;
    area?: string;
    unit?: "SHOP" | "SEDE";
    manager?: string;
    birth: Date;
    hire: Date;
    type?: Prisma.EmployeeCreateInput["employmentType"];
    status?: Prisma.EmployeeCreateInput["status"];
  }

  // Datas pensadas para gerar aniversários e marcos próximos de "hoje".
  const y = NOW.getFullYear();
  const seeds: Seed[] = [
    { key: "ceo", first: "Ricardo", last: "Peralta", pos: "PRES", dept: "DIR", unit: "SEDE", birth: dateAt(1968, 3, 12), hire: yearsAgo(21, 1, 10) },

    { key: "dir_ops", first: "Helena", last: "Martins", pos: "DIR", dept: "OPS", unit: "SHOP", manager: "ceo", birth: dateAt(1975, 9, 2), hire: yearsAgo(15, 5, 3) },
    { key: "dir_fin", first: "Paulo", last: "Andrade", pos: "DIR", dept: "FIN", unit: "SEDE", manager: "ceo", birth: dateAt(1972, 6, 25), hire: yearsAgo(12, 2, 20) },
    { key: "dir_com", first: "Beatriz", last: "Nogueira", pos: "DIR", dept: "COM", unit: "SEDE", manager: "ceo", birth: dateAt(1978, 11, 8), hire: yearsAgo(10, 8, 31) },

    // RH
    { key: "ger_rh", first: "Fernanda", last: "Lopes", pos: "GER", dept: "RH", area: "Departamento Pessoal", unit: "SEDE", manager: "ceo", birth: dateAt(1983, 8, 31), hire: yearsAgo(8, 3, 5) },
    { key: "coord_rs", first: "Camila", last: "Souza", pos: "COORD", dept: "RH", area: "Recrutamento & Seleção", unit: "SEDE", manager: "ger_rh", birth: dateAt(1990, 9, 4), hire: yearsAgo(5, 4, 12) },
    { key: "ana_dp", first: "Bruno", last: "Ferreira", pos: "ANA", dept: "RH", area: "Departamento Pessoal", unit: "SEDE", manager: "ger_rh", birth: dateAt(1994, 1, 22), hire: yearsAgo(3, 6, 1) },
    { key: "assist_rh", first: "Larissa", last: "Gomes", pos: "ASSIST", dept: "RH", area: "Recrutamento & Seleção", unit: "SEDE", manager: "coord_rs", birth: dateAt(1998, 12, 15), hire: daysAgo(40), status: "EXPERIENCIA" },

    // Financeiro
    { key: "ger_fin", first: "Marcelo", last: "Ribeiro", pos: "GER", dept: "FIN", area: "Controladoria", unit: "SEDE", manager: "dir_fin", birth: dateAt(1981, 7, 19), hire: yearsAgo(9, 1, 15) },
    { key: "coord_cp", first: "Patrícia", last: "Alves", pos: "COORD", dept: "FIN", area: "Contas a Pagar", unit: "SEDE", manager: "ger_fin", birth: dateAt(1988, 4, 27), hire: yearsAgo(6, 9, 9) },
    { key: "ana_cr", first: "Rafael", last: "Barbosa", pos: "ANAS", dept: "FIN", area: "Contas a Receber", unit: "SEDE", manager: "ger_fin", birth: dateAt(1991, 2, 3), hire: yearsAgo(4, 11, 20) },
    { key: "assist_fin", first: "Juliana", last: "Castro", pos: "ASSIST", dept: "FIN", area: "Contas a Pagar", unit: "SEDE", manager: "coord_cp", birth: dateAt(1996, 10, 5), hire: yearsAgo(2, 0, 10) },
    { key: "estag_fin", first: "Lucas", last: "Pereira", pos: "ESTAG", dept: "FIN", area: "Controladoria", unit: "SEDE", manager: "ger_fin", birth: dateAt(2002, 9, 6), hire: daysAgo(20), type: "ESTAGIO", status: "EXPERIENCIA" },

    // Jurídico
    { key: "coord_jur", first: "Renata", last: "Dias", pos: "COORD", dept: "JUR", area: "Contratos", unit: "SEDE", manager: "dir_fin", birth: dateAt(1985, 5, 30), hire: yearsAgo(7, 7, 7) },
    { key: "ana_jur", first: "Thiago", last: "Moura", pos: "ANA", dept: "JUR", area: "Contencioso", unit: "SEDE", manager: "coord_jur", birth: dateAt(1993, 3, 18), hire: yearsAgo(3, 2, 25) },

    // Marketing
    { key: "ger_mkt", first: "Aline", last: "Cardoso", pos: "GER", dept: "MKT", area: "Comunicação", unit: "SEDE", manager: "dir_com", birth: dateAt(1986, 8, 28), hire: yearsAgo(6, 3, 14) },
    { key: "ana_mkt", first: "Diego", last: "Rocha", pos: "ANA", dept: "MKT", area: "Eventos", unit: "SHOP", manager: "ger_mkt", birth: dateAt(1995, 6, 11), hire: yearsAgo(2, 5, 5) },
    { key: "assist_mkt", first: "Natália", last: "Freitas", pos: "ASSIST", dept: "MKT", area: "Comunicação", unit: "SEDE", manager: "ger_mkt", birth: dateAt(1999, 11, 2), hire: yearsAgo(1, 1, 8) },

    // Comercial
    { key: "ger_com", first: "Eduardo", last: "Teixeira", pos: "GER", dept: "COM", area: "Locação", unit: "SEDE", manager: "dir_com", birth: dateAt(1980, 10, 21), hire: yearsAgo(9, 6, 2) },
    { key: "ana_loc", first: "Vanessa", last: "Ramos", pos: "ANAS", dept: "COM", area: "Locação", unit: "SEDE", manager: "ger_com", birth: dateAt(1989, 12, 9), hire: yearsAgo(5, 8, 19) },
    { key: "assist_com", first: "Felipe", last: "Cunha", pos: "ASSIST", dept: "COM", area: "Relacionamento com Lojistas", unit: "SHOP", manager: "ger_com", birth: dateAt(1997, 7, 14), hire: yearsAgo(2, 10, 3) },

    // TI
    { key: "ger_ti", first: "Gustavo", last: "Mendes", pos: "GER", dept: "TI", area: "Sistemas", unit: "SEDE", manager: "dir_fin", birth: dateAt(1984, 9, 8), hire: yearsAgo(7, 0, 25) },
    { key: "ana_ti", first: "Priscila", last: "Araújo", pos: "ANAS", dept: "TI", area: "Infraestrutura", unit: "SEDE", manager: "ger_ti", birth: dateAt(1992, 4, 16), hire: yearsAgo(4, 3, 30) },
    { key: "assist_ti", first: "Rodrigo", last: "Santos", pos: "ASSIST", dept: "TI", area: "Sistemas", unit: "SEDE", manager: "ger_ti", birth: dateAt(2000, 2, 28), hire: daysAgo(75), status: "EXPERIENCIA" },

    // Operações — Segurança
    { key: "ger_ops", first: "Sandra", last: "Correia", pos: "GER", dept: "OPS", area: "Segurança", unit: "SHOP", manager: "dir_ops", birth: dateAt(1979, 8, 30), hire: yearsAgo(11, 2, 2) },
    { key: "coord_seg", first: "Anderson", last: "Pinto", pos: "COORD", dept: "OPS", area: "Segurança", unit: "SHOP", manager: "ger_ops", birth: dateAt(1987, 1, 12), hire: yearsAgo(6, 5, 17) },
    { key: "coord_lim", first: "Cristiane", last: "Melo", pos: "COORD", dept: "OPS", area: "Limpeza & Conservação", unit: "SHOP", manager: "ger_ops", birth: dateAt(1983, 3, 3), hire: yearsAgo(8, 9, 21) },
    { key: "coord_man", first: "Wagner", last: "Batista", pos: "COORD", dept: "OPS", area: "Manutenção", unit: "SHOP", manager: "ger_ops", birth: dateAt(1976, 5, 6), hire: yearsAgo(13, 4, 4) },
    { key: "coord_est", first: "Simone", last: "Cardim", pos: "COORD", dept: "OPS", area: "Estacionamento", unit: "SHOP", manager: "ger_ops", birth: dateAt(1990, 11, 27), hire: yearsAgo(5, 1, 13) },
  ];

  // Operadores (equipes maiores em Operações) — gera volume realista.
  const opsNames = [
    ["Marcos", "Vieira"], ["Luana", "Campos"], ["Sérgio", "Duarte"], ["Tatiane", "Moreira"],
    ["Jonas", "Farias"], ["Bianca", "Nunes"], ["Adriano", "Cardozo"], ["Vera", "Lima"],
    ["Cláudio", "Reis"], ["Elaine", "Pires"], ["Marcelo", "Tavares"], ["Fábio", "Coelho"],
    ["Rosana", "Amaral"], ["Ivan", "Prado"], ["Débora", "Fonseca"], ["Nelson", "Guedes"],
    ["Sabrina", "Macedo"], ["Otávio", "Barros"], ["Regina", "Xavier"], ["Alexandre", "Brito"],
  ];
  const opsCoords = ["coord_seg", "coord_lim", "coord_man", "coord_est"];
  const opsAreas = ["Segurança", "Limpeza & Conservação", "Manutenção", "Estacionamento"];
  opsNames.forEach((nm, i) => {
    const ci = i % opsCoords.length;
    const monthsBack = 4 + i * 3;
    seeds.push({
      key: `oper_${i}`,
      first: nm[0],
      last: nm[1],
      pos: i % 7 === 0 ? "AUX" : "OPER",
      dept: "OPS",
      area: opsAreas[ci],
      unit: "SHOP",
      manager: opsCoords[ci],
      birth: dateAt(1980 + (i % 20), (i % 12), 1 + (i % 27)),
      hire: new Date(NOW.getFullYear(), NOW.getMonth() - (monthsBack % 200), 1 + (i % 26)),
      type: i % 9 === 0 ? "TEMPORARIO" : "CLT",
    });
  });

  const idByKey: Record<string, string> = {};
  let matricula = 1000;
  // Cria respeitando a dependência de gestor (ordena por profundidade).
  const created = new Set<string>();
  const ordered: Seed[] = [];
  const remaining = [...seeds];
  while (remaining.length) {
    const before = remaining.length;
    for (let i = remaining.length - 1; i >= 0; i--) {
      const s = remaining[i];
      if (!s.manager || created.has(s.manager)) {
        ordered.push(s);
        created.add(s.key);
        remaining.splice(i, 1);
      }
    }
    if (remaining.length === before) throw new Error("Ciclo na hierarquia do seed.");
  }

  let idx = 0;
  for (const s of ordered) {
    matricula++;
    idx++;
    const fullName = `${s.first} ${s.last}`;
    const unitId = s.unit === "SHOP" ? unitShopping.id : unitSede.id;
    const areaId = s.area ? areas[`${s.dept}:${s.area}`] : undefined;
    const emp = await prisma.employee.create({
      data: {
        employeeNumber: String(matricula),
        firstName: s.first,
        lastName: s.last,
        fullName,
        birthDate: s.birth,
        corporateEmail:
          `${s.first}.${s.last}`.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "") +
          `.${matricula}@litoralplaza.com.br`,
        phone: `(13) 9${String(80000000 + idx * 137).slice(0, 8)}`,
        cpfEncrypted: encryptField(genCpf(idx)),
        hireDate: s.hire,
        employmentType: s.type ?? "CLT",
        workSchedule: s.type === "ESTAGIO" ? "30h semanais" : "44h semanais",
        status: s.status ?? "ATIVO",
        companyId: company.id,
        unitId,
        departmentId: departments[s.dept],
        areaId,
        positionId: positions[s.pos],
        costCenterId: costCenters[s.dept],
        managerId: s.manager ? idByKey[s.manager] : undefined,
        movements: {
          create: {
            type: "ADMISSAO",
            effectiveDate: s.hire,
            description: `Admissão de ${fullName}.`,
          },
        },
      },
    });
    idByKey[s.key] = emp.id;
  }
  console.log(`   ${ordered.length} colaboradores criados.`);

  // Algumas movimentações adicionais (promoções/transferências) para histórico.
  await prisma.employeeMovement.create({
    data: { employeeId: idByKey["coord_rs"], type: "PROMOCAO", effectiveDate: yearsAgo(2, 3, 1), description: "Promoção de Analista para Coordenador(a) de R&S." },
  });
  await prisma.employeeMovement.create({
    data: { employeeId: idByKey["ana_cr"], type: "PROMOCAO", effectiveDate: yearsAgo(1, 5, 10), description: "Promoção para Analista Sênior." },
  });
  await prisma.employeeMovement.create({
    data: { employeeId: idByKey["assist_com"], type: "TRANSFERENCIA", effectiveDate: yearsAgo(1, 0, 20), description: "Transferência para Relacionamento com Lojistas." },
  });

  // -------------------------------------------------------------------------
  // Férias (períodos aquisitivos e saldos)
  // -------------------------------------------------------------------------
  console.log("🏖️  Criando saldos de férias...");
  const allEmployees = await prisma.employee.findMany({ select: { id: true, hireDate: true, status: true } });
  for (const e of allEmployees) {
    if (e.status === "DESLIGADO") continue;
    // Período aquisitivo mais recente completo.
    const yearsWorked = Math.max(0, NOW.getFullYear() - e.hireDate.getFullYear() - 1);
    const acqStart = new Date(e.hireDate);
    acqStart.setFullYear(e.hireDate.getFullYear() + yearsWorked);
    if (acqStart > NOW) continue; // ainda em aquisição inicial
    const acqEnd = new Date(acqStart);
    acqEnd.setFullYear(acqStart.getFullYear() + 1);
    const deadline = new Date(acqEnd);
    deadline.setFullYear(acqEnd.getFullYear() + 1);
    const used = Math.random() < 0.4 ? [0, 10, 15][Math.floor(Math.random() * 3)] : 0;
    await prisma.vacationBalance.create({
      data: {
        employeeId: e.id,
        acquisitionStart: acqStart,
        acquisitionEnd: acqEnd,
        concessiveDeadline: deadline,
        entitledDays: 30,
        usedDays: used,
        scheduledDays: 0,
      },
    });
  }

  // Alguns saldos vencidos / a vencer (para alertas) nos colaboradores mais antigos.
  const antigos = await prisma.employee.findMany({
    where: { hireDate: { lte: yearsAgo(6) }, status: { not: "DESLIGADO" } },
    take: 4,
    select: { id: true },
  });
  for (let i = 0; i < antigos.length; i++) {
    const venc = i < 2 ? daysAgo(20) : daysAgo(-45); // vencido / a vencer em 45 dias
    const acqStart = new Date(venc); acqStart.setFullYear(acqStart.getFullYear() - 2);
    const acqEnd = new Date(acqStart); acqEnd.setFullYear(acqStart.getFullYear() + 1);
    await prisma.vacationBalance.create({
      data: {
        employeeId: antigos[i].id,
        acquisitionStart: acqStart,
        acquisitionEnd: acqEnd,
        concessiveDeadline: venc,
        entitledDays: 30,
        usedDays: 0,
        scheduledDays: 0,
      },
    });
  }

  // -------------------------------------------------------------------------
  // Solicitações de férias (fluxo em vários estágios)
  // -------------------------------------------------------------------------
  console.log("📝 Criando solicitações de férias...");
  const reqTargets = await prisma.vacationBalance.findMany({
    where: { usedDays: 0 },
    take: 8,
    include: { employee: { select: { id: true, fullName: true } } },
  });
  const statuses = ["SOLICITADA", "APROVADA_GESTOR", "APROVADA_RH", "CONFIRMADA", "CONFIRMADA", "REPROVADA"] as const;
  for (let i = 0; i < Math.min(6, reqTargets.length); i++) {
    const b = reqTargets[i];
    const start = daysAgo(-15 - i * 20);
    const end = new Date(start); end.setDate(end.getDate() + 14);
    const status = statuses[i];
    const req = await prisma.vacationRequest.create({
      data: {
        employeeId: b.employeeId,
        balanceId: b.id,
        startDate: start,
        endDate: end,
        days: 15,
        status,
        approvalHistory: {
          create: { action: "SOLICITAR", toStatus: "SOLICITADA", actorName: b.employee.fullName },
        },
      },
    });
    if (status === "CONFIRMADA") {
      await prisma.vacationBalance.update({ where: { id: b.id }, data: { scheduledDays: { increment: 15 } } });
      await prisma.vacationApprovalHistory.create({ data: { requestId: req.id, action: "CONFIRMAR", fromStatus: "APROVADA_RH", toStatus: "CONFIRMADA", actorName: "RH" } });
    }
  }
  // Uma pessoa de férias AGORA (para o card "de férias hoje").
  if (reqTargets[6]) {
    const b = reqTargets[6];
    const start = daysAgo(5); const end = daysAgo(-10);
    const req = await prisma.vacationRequest.create({
      data: { employeeId: b.employeeId, balanceId: b.id, startDate: start, endDate: end, days: 15, status: "CONFIRMADA",
        approvalHistory: { create: { action: "CONFIRMAR", toStatus: "CONFIRMADA", actorName: "RH" } } },
    });
    await prisma.vacationBalance.update({ where: { id: b.id }, data: { scheduledDays: { increment: 15 } } });
    void req;
  }

  // -------------------------------------------------------------------------
  // Contratos de experiência (para recém-admitidos)
  // -------------------------------------------------------------------------
  console.log("🧪 Criando contratos de experiência...");
  const recentes = await prisma.employee.findMany({
    where: { status: "EXPERIENCIA" },
    select: { id: true, hireDate: true },
  });
  for (const e of recentes) {
    const first = new Date(e.hireDate); first.setDate(first.getDate() + 45);
    await prisma.probationPeriod.create({
      data: { employeeId: e.id, startDate: e.hireDate, firstEndDate: first, status: "EM_ANDAMENTO" },
    });
  }

  // -------------------------------------------------------------------------
  // Vagas
  // -------------------------------------------------------------------------
  console.log("💼 Criando vagas...");
  const vagas: Prisma.JobVacancyCreateManyInput[] = [
    { code: "VG-2026-001", positionId: positions["ANA"], areaName: "Contas a Pagar", managerId: idByKey["ger_fin"], reason: "Aumento de quadro", status: "ABERTA", openedAt: daysAgo(25), expectedFillDate: daysAgo(-20) },
    { code: "VG-2026-002", positionId: positions["OPER"], areaName: "Segurança", managerId: idByKey["coord_seg"], reason: "Substituição", status: "EM_PROCESSO", openedAt: daysAgo(50), expectedFillDate: daysAgo(5), headcount: 2 },
    { code: "VG-2026-003", positionId: positions["ANAS"], areaName: "Sistemas", managerId: idByKey["ger_ti"], reason: "Novo projeto", status: "ABERTA", openedAt: daysAgo(10), expectedFillDate: daysAgo(-40) },
    { code: "VG-2026-004", positionId: positions["ASSIST"], areaName: "Eventos", managerId: idByKey["ger_mkt"], reason: "Substituição", status: "PREENCHIDA", openedAt: daysAgo(90), expectedFillDate: daysAgo(30) },
  ];
  await prisma.jobVacancy.createMany({ data: vagas });

  // -------------------------------------------------------------------------
  // Documentos (com arquivos-placeholder reais no armazenamento)
  // -------------------------------------------------------------------------
  console.log("📎 Criando documentos...");
  const uploadsDir = path.resolve(process.cwd(), "uploads");
  fs.mkdirSync(uploadsDir, { recursive: true });
  const docTargets = await prisma.employee.findMany({ take: 6, select: { id: true, fullName: true, employeeNumber: true } });
  const docDefs = [
    { type: "ASO" as const, name: "ASO — Exame Periódico", expiry: daysAgo(-20) },
    { type: "CONTRATO" as const, name: "Contrato de Trabalho", expiry: null },
    { type: "ASO" as const, name: "ASO — Exame Periódico", expiry: daysAgo(10) }, // vencido
    { type: "CERTIFICADO" as const, name: "Certificado NR-10", expiry: daysAgo(-5) },
    { type: "COMPROVANTE_RESIDENCIA" as const, name: "Comprovante de Residência", expiry: null },
    { type: "DIPLOMA" as const, name: "Diploma", expiry: null },
  ];
  for (let i = 0; i < docTargets.length; i++) {
    const t = docTargets[i];
    const def = docDefs[i % docDefs.length];
    const storageKey = `${t.employeeNumber}/${Date.now()}-${i}.txt`;
    const filePath = path.join(uploadsDir, storageKey);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const content = `Documento de demonstração\n${def.name}\nColaborador: ${t.fullName}\n`;
    fs.writeFileSync(filePath, content, "utf8");
    await prisma.employeeDocument.create({
      data: {
        employeeId: t.id,
        type: def.type,
        name: def.name,
        fileName: `${def.name}.txt`,
        storageKey,
        mimeType: "text/plain",
        sizeBytes: Buffer.byteLength(content),
        expiryDate: def.expiry,
        issueDate: daysAgo(200),
      },
    });
  }

  // -------------------------------------------------------------------------
  // Usuários (um por perfil)
  // -------------------------------------------------------------------------
  console.log("🔐 Criando usuários de acesso...");
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const users = [
    { email: "admin@litoralplaza.com.br", name: "Administrador do Sistema", role: "ADMIN" as const, employeeId: null as string | null },
    { email: "diretoria@litoralplaza.com.br", name: "Ricardo Peralta", role: "DIRETORIA" as const, employeeId: idByKey["ceo"] },
    { email: "rh@litoralplaza.com.br", name: "Fernanda Lopes", role: "RH" as const, employeeId: idByKey["ger_rh"] },
    { email: "gestor@litoralplaza.com.br", name: "Sandra Correia", role: "GESTOR" as const, employeeId: idByKey["ger_ops"] },
    { email: "colaborador@litoralplaza.com.br", name: "Bruno Ferreira", role: "COLABORADOR" as const, employeeId: idByKey["ana_dp"] },
  ];
  for (const u of users) {
    await prisma.user.create({ data: { ...u, passwordHash } });
  }

  // -------------------------------------------------------------------------
  // Alertas (gerados a partir do estado atual)
  // -------------------------------------------------------------------------
  console.log("🔔 Gerando alertas...");
  const alertCount = await AlertService.generateAll(NOW);

  console.log("\n✅ Seed concluído.");
  console.log(`   Colaboradores: ${allEmployees.length}`);
  console.log(`   Alertas gerados: ${alertCount}`);
  console.log(`   Usuários: ${users.length} (senha de demonstração: ${DEMO_PASSWORD})`);
}

main()
  .catch((e) => {
    console.error("❌ Erro no seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
