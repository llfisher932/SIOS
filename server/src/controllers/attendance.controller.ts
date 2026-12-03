import type { Request, Response } from "express";
import * as attendanceModel from "../models/attendance.model.js";
import type { AttendanceEntry, ClassSelection } from "../models/attendance.model.js";
import { currentAccount } from "../middleware/requireAuth.js";

const DENIED = {
  FORBIDDEN: { status: 403, error: "You don't have access to attendance." },
  NOT_IN_CLASS: { status: 400, error: "One of those students isn't enrolled in this class." },
} as const;

function sendDenied(res: Response, reason: keyof typeof DENIED) {
  const { status, error } = DENIED[reason];
  res.status(status).json({ error });
}

const STATUSES = ["PRESENT", "ABSENT", "LATE", "EXCUSED"] as const;
const MAX_NOTE_LENGTH = 200;

// Returns the value only if it's one of the allowed options.
function pick<T extends string>(value: unknown, options: readonly T[]): T | undefined {
  return options.find((option) => option === value);
}

// Dates arrive as "yyyy-mm-dd"; anything else is invalid.
function parseDate(value: unknown): Date | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

// The client sends its local date, which can run a day ahead of the server's UTC date.
function isFuture(date: Date): boolean {
  const tomorrow = new Date();
  tomorrow.setUTCHours(0, 0, 0, 0);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  return date > tomorrow;
}

function parseSelection(source: unknown): { ok: true; selection: ClassSelection } | { ok: false; error: string } {
  const s = (typeof source === "object" && source !== null ? source : {}) as Record<string, unknown>;
  const date = parseDate(s.date);
  if (!date) return { ok: false, error: "Pick a valid date." };
  if (isFuture(date)) return { ok: false, error: "Attendance can't be taken for a future date." };

  const program = typeof s.program === "string" ? s.program.trim() : "";
  const site = typeof s.site === "string" ? s.site.trim() : "";
  if (!program || !site) return { ok: false, error: "Pick a class and site." };
  return { ok: true, selection: { date, program, site } };
}

function parseEntries(value: unknown): { ok: true; entries: AttendanceEntry[] } | { ok: false; error: string } {
  if (!Array.isArray(value)) return { ok: false, error: "Mark at least one student." };

  const entries: AttendanceEntry[] = [];
  const seen = new Set<number>();
  for (const raw of value) {
    const e = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
    const studentId = Number(e.studentId);
    const status = pick(e.status, STATUSES);
    if (!Number.isInteger(studentId) || studentId <= 0 || !status) return { ok: false, error: "Every entry needs a student and a status." };
    if (seen.has(studentId)) return { ok: false, error: "A student was marked twice." };
    seen.add(studentId);

    const note = typeof e.note === "string" && e.note.trim() ? e.note.trim() : null;
    if (note && note.length > MAX_NOTE_LENGTH) return { ok: false, error: `Notes can be at most ${MAX_NOTE_LENGTH} characters.` };
    entries.push({ studentId, status, note });
  }
  if (entries.length === 0) return { ok: false, error: "Mark at least one student." };
  return { ok: true, entries };
}

export async function getRoster(req: Request, res: Response) {
  const parsed = parseSelection(req.query);
  if (!parsed.ok) return res.status(400).json({ error: parsed.error });

  const result = await attendanceModel.getRoster(currentAccount(res), parsed.selection);
  if (!result.ok) return sendDenied(res, result.reason);
  res.json({ roster: result.roster });
}

export async function saveAttendance(req: Request, res: Response) {
  const parsed = parseSelection(req.body);
  if (!parsed.ok) return res.status(400).json({ error: parsed.error });
  const entries = parseEntries(req.body?.entries);
  if (!entries.ok) return res.status(400).json({ error: entries.error });

  const result = await attendanceModel.saveAttendance(currentAccount(res), parsed.selection, entries.entries);
  if (!result.ok) return sendDenied(res, result.reason);
  res.json({ roster: result.roster });
}
