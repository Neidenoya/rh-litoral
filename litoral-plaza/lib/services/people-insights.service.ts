import { prisma } from "@/lib/db/prisma";
import {
  isBirthdayOn,
  isBirthdayInWeek,
  isBirthdayInMonth,
  nextBirthday,
  calculateAge,
  calculateTenure,
  nextTenureMilestone,
  type Tenure,
} from "@/lib/utils/dates";

export interface BirthdayPerson {
  id: string;
  fullName: string;
  preferredName: string | null;
  positionName: string;
  areaName: string | null;
  photoUrl: string | null;
  birthDate: Date;
  day: number;
  month: number;
  turningAge: number;
  daysUntil: number;
}

export interface AnniversaryPerson {
  id: string;
  fullName: string;
  positionName: string;
  areaName: string | null;
  photoUrl: string | null;
  hireDate: Date;
  tenure: Tenure;
  milestone: number | null;
  milestoneDate: Date | null;
  daysUntilMilestone: number | null;
}

export class PeopleInsightsService {
  private static async loadActive(restrictToIds?: string[]) {
    if (restrictToIds && restrictToIds.length === 0) return [];
    return prisma.employee.findMany({
      where: {
        status: { not: "DESLIGADO" },
        ...(restrictToIds ? { id: { in: restrictToIds } } : {}),
      },
      select: {
        id: true,
        fullName: true,
        preferredName: true,
        birthDate: true,
        hireDate: true,
        photoUrl: true,
        position: { select: { name: true } },
        area: { select: { name: true } },
      },
    });
  }

  static async getBirthdays(restrictToIds?: string[], ref: Date = new Date()) {
    const employees = await this.loadActive(restrictToIds);
    const map = (e: (typeof employees)[number]): BirthdayPerson => {
      const nb = nextBirthday(e.birthDate, ref);
      return {
        id: e.id,
        fullName: e.fullName,
        preferredName: e.preferredName,
        positionName: e.position?.name ?? "—",
        areaName: e.area?.name ?? null,
        photoUrl: e.photoUrl,
        birthDate: e.birthDate,
        day: e.birthDate.getDate(),
        month: e.birthDate.getMonth() + 1,
        turningAge: nb.turningAge,
        daysUntil: nb.daysUntil,
      };
    };
    const byDay = (a: BirthdayPerson, b: BirthdayPerson) => a.day - b.day;
    return {
      today: employees.filter((e) => isBirthdayOn(e.birthDate, ref)).map(map).sort(byDay),
      week: employees.filter((e) => isBirthdayInWeek(e.birthDate, ref)).map(map).sort(byDay),
      month: employees.filter((e) => isBirthdayInMonth(e.birthDate, ref)).map(map).sort(byDay),
    };
  }

  static async getUpcomingAnniversaries(
    restrictToIds?: string[],
    ref: Date = new Date(),
  ): Promise<AnniversaryPerson[]> {
    const employees = await this.loadActive(restrictToIds);
    return employees
      .map((e) => {
        const next = nextTenureMilestone(e.hireDate, ref);
        return {
          id: e.id,
          fullName: e.fullName,
          positionName: e.position?.name ?? "—",
          areaName: e.area?.name ?? null,
          photoUrl: e.photoUrl,
          hireDate: e.hireDate,
          tenure: calculateTenure(e.hireDate, ref),
          milestone: next?.milestone ?? null,
          milestoneDate: next?.date ?? null,
          daysUntilMilestone: next?.daysUntil ?? null,
        };
      })
      .filter((a) => a.milestone !== null)
      .sort((a, b) => (a.daysUntilMilestone ?? Infinity) - (b.daysUntilMilestone ?? Infinity));
  }

  static async getTenureRanking(restrictToIds?: string[], ref: Date = new Date()) {
    const employees = await this.loadActive(restrictToIds);
    return employees
      .map((e) => ({
        id: e.id,
        fullName: e.fullName,
        positionName: e.position?.name ?? "—",
        areaName: e.area?.name ?? null,
        photoUrl: e.photoUrl,
        hireDate: e.hireDate,
        tenure: calculateTenure(e.hireDate, ref),
      }))
      .sort((a, b) => b.tenure.totalDays - a.tenure.totalDays);
  }

  static ageOf(birthDate: Date, ref: Date = new Date()) {
    return calculateAge(birthDate, ref);
  }
}
