import prisma from "../db.js";
import type { AttendanceStatus, Prisma } from "../generated/prisma/client.js";
import type { AccountSummary } from "./account.model.js";

// Students under this share of classes attended are flagged (75% in the wireframes).
export const ATTENDANCE_THRESHOLD = 0.75;
const RATE_WINDOW_DAYS = 30;

// A class is a program at a site on one day.
export type ClassSelection = { date: Date; program: string; site: string };

export type AttendanceEntry = {
  studentId: number;
  status: AttendanceStatus;
  note: string | null;
};

export type RosterEntry = {
  studentId: number;
  firstName: string;
  lastName: string;
  status: AttendanceStatus | null; // null until someone marks them for this date
  note: string | null;
  rate: number | null;
};

type Denied = { ok: false; reason: "FORBIDDEN" | "NOT_IN_CLASS" };

// Any staff member can take attendance (use case 3.2.2).
export function canTakeAttendance(viewer: AccountSummary): boolean {
  return viewer.type === "STAFF";
}

// Share of the last 30 days' classes each student attended. Late counts as attended
// and excused absences are left out, so they neither help nor hurt. No counted classes gives null.
export async function attendanceRates(studentIds: number[]): Promise<Map<number, number | null>> {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - RATE_WINDOW_DAYS);

  const groups = await prisma.attendanceRecord.groupBy({
    by: ["studentId", "status"],
    where: { studentId: { in: studentIds }, date: { gte: since }, status: { not: "EXCUSED" } },
    _count: { _all: true },
  });

  const totals = new Map<number, { attended: number; counted: number }>();
  for (const group of groups) {
    const total = totals.get(group.studentId) ?? { attended: 0, counted: 0 };
    total.counted += group._count._all;
    if (group.status !== "ABSENT") total.attended += group._count._all;
    totals.set(group.studentId, total);
  }
  return new Map(
    studentIds.map((id) => {
      const total = totals.get(id);
      return [id, total && total.counted > 0 ? total.attended / total.counted : null];
    }),
  );
}

// Active, non-archived students enrolled in the program at that site.
function classWhere({ program, site }: ClassSelection): Prisma.StudentWhereInput {
  return { archivedAt: null, status: "ACTIVE", program, site };
}

async function loadRoster(selection: ClassSelection): Promise<RosterEntry[]> {
  const students = await prisma.student.findMany({
    where: classWhere(selection),
    select: {
      id: true,
      firstName: true,
      lastName: true,
      attendance: { where: { date: selection.date }, select: { status: true, note: true } },
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });
  const rates = await attendanceRates(students.map((student) => student.id));

  return students.map((student) => ({
    studentId: student.id,
    firstName: student.firstName,
    lastName: student.lastName,
    status: student.attendance[0]?.status ?? null,
    note: student.attendance[0]?.note ?? null,
    rate: rates.get(student.id) ?? null,
  }));
}

export async function getRoster(
  viewer: AccountSummary,
  selection: ClassSelection,
): Promise<{ ok: true; roster: RosterEntry[] } | Denied> {
  if (!canTakeAttendance(viewer)) return { ok: false, reason: "FORBIDDEN" };
  return { ok: true, roster: await loadRoster(selection) };
}

// Saves the marked students only; anyone left unmarked keeps whatever was saved before.
// Returns the refreshed roster so the page shows the new rates.
export async function saveAttendance(
  viewer: AccountSummary,
  selection: ClassSelection,
  entries: AttendanceEntry[],
): Promise<{ ok: true; roster: RosterEntry[] } | Denied> {
  if (!canTakeAttendance(viewer)) return { ok: false, reason: "FORBIDDEN" };

  const enrolled = await prisma.student.findMany({ where: classWhere(selection), select: { id: true } });
  const enrolledIds = new Set(enrolled.map((student) => student.id));
  if (entries.some((entry) => !enrolledIds.has(entry.studentId))) return { ok: false, reason: "NOT_IN_CLASS" };

  const { date } = selection;
  await prisma.$transaction(
    entries.map(({ studentId, status, note }) =>
      prisma.attendanceRecord.upsert({
        where: { studentId_date: { studentId, date } },
        update: { status, note, recordedById: viewer.id },
        create: { studentId, date, status, note, recordedById: viewer.id },
      }),
    ),
  );
  return { ok: true, roster: await loadRoster(selection) };
}
