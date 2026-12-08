import type { Request, Response } from "express";
import * as profileModel from "../models/profile.model.js";
import * as accountModel from "../models/account.model.js";
import { currentAccount } from "../middleware/requireAuth.js";

const DENIED = {
  FORBIDDEN: { status: 403, error: "You don't have access to this profile." },
  NOT_FOUND: { status: 404, error: "That profile wasn't found." },
  SELF: { status: 400, error: "You can't deactivate your own profile." },
  ALREADY_DEACTIVATED: { status: 409, error: "This profile is already deactivated." },
  CONTACT_NOT_FOUND: { status: 404, error: "That contact wasn't found." },
  STUDENT_NOT_FOUND: { status: 404, error: "That student wasn't found." },
  PARENT_INACTIVE: { status: 409, error: "This profile is deactivated, so students can't be linked to it." },
  STAFF_INACTIVE: { status: 409, error: "This profile is deactivated, so it can't be edited." },
  NOT_LINKED: { status: 404, error: "That student isn't linked to this profile." },
} as const;

// Ids must be positive integers; anything else is treated as not found.
function parsePositiveInt(value: unknown): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Profile ids are account ids.
function parseId(req: Request): number | null {
  return parsePositiveInt(req.params.id);
}

function sendDenied(res: Response, reason: keyof typeof DENIED) {
  const { status, error } = DENIED[reason];
  res.status(status).json({ error });
}

type EditResult =
  | { ok: true; profile: object }
  | { ok: false; reason: "INVALID"; errors: object }
  | { ok: false; reason: keyof typeof DENIED };

// Invalid fields come back as { errors: { field: message } } so the form can show them inline.
function sendEditResult(res: Response, result: EditResult, status = 200) {
  if (result.ok) {
    const { ok: _ok, ...body } = result;
    res.status(status).json(body);
  } else if (result.reason === "INVALID") {
    res.status(400).json({ error: "Check the highlighted fields.", errors: result.errors });
  } else {
    sendDenied(res, result.reason);
  }
}

export async function getOwnProfile(_req: Request, res: Response) {
  const result = await profileModel.getOwnProfile(currentAccount(res));
  if (!result.ok) return sendDenied(res, result.reason);
  res.json({ profile: result.profile });
}

export async function updateOwnProfile(req: Request, res: Response) {
  const { email, phone, address } = req.body ?? {};
  if (typeof email !== "string" || typeof phone !== "string" || typeof address !== "string") {
    res.status(400).json({ error: "Email, phone and address are required." });
    return;
  }

  const viewer = currentAccount(res);
  sendEditResult(res, await profileModel.updateParentProfile(viewer, viewer.id, { email, phone, address }));
}

// Returns the contact fields if the body has the right types.
function contactBody(req: Request): profileModel.ContactChanges | null {
  const { firstName, lastName, relationship, phone, authorizedPickup } = req.body ?? {};
  const texts = [firstName, lastName, relationship, phone];
  if (!texts.every((value) => typeof value === "string") || typeof authorizedPickup !== "boolean") return null;
  return { firstName, lastName, relationship, phone, authorizedPickup };
}

const BAD_CONTACT = "First name, last name, relationship, phone and pickup permission are required.";

export async function addOwnContact(req: Request, res: Response) {
  const changes = contactBody(req);
  if (!changes) {
    res.status(400).json({ error: BAD_CONTACT });
    return;
  }

  const viewer = currentAccount(res);
  sendEditResult(res, await profileModel.addContact(viewer, viewer.id, changes));
}

export async function updateOwnContact(req: Request, res: Response) {
  const contactId = parsePositiveInt(req.params.contactId);
  if (!contactId) return sendDenied(res, "CONTACT_NOT_FOUND");
  const changes = contactBody(req);
  if (!changes) {
    res.status(400).json({ error: BAD_CONTACT });
    return;
  }

  const viewer = currentAccount(res);
  sendEditResult(res, await profileModel.updateContact(viewer, viewer.id, contactId, changes));
}

export async function removeOwnContact(req: Request, res: Response) {
  const contactId = parsePositiveInt(req.params.contactId);
  if (!contactId) return sendDenied(res, "CONTACT_NOT_FOUND");

  const viewer = currentAccount(res);
  sendEditResult(res, await profileModel.removeContact(viewer, viewer.id, contactId));
}

const TYPES = ["PARENT", "STAFF"] as const;
const STATUSES = ["ACTIVE", "PENDING", "INACTIVE"] as const;
const ROLES = ["STAFF", "ADMIN", "SUPER_ADMIN"] as const;

// Returns the value only if it's one of the allowed options.
function pick<T extends string>(value: unknown, options: readonly T[]): T | undefined {
  return options.find((option) => option === value);
}

export async function searchProfiles(req: Request, res: Response) {
  const { q, type, status } = req.query;
  const result = await profileModel.searchProfiles(currentAccount(res), {
    q: typeof q === "string" ? q : undefined,
    type: pick(type, TYPES),
    status: pick(status, STATUSES),
  });
  if (!result.ok) return sendDenied(res, result.reason);
  res.json({ profiles: result.profiles });
}

export async function getProfile(req: Request, res: Response) {
  const accountId = parseId(req);
  if (!accountId) return sendDenied(res, "NOT_FOUND");

  const result = await profileModel.getProfile(currentAccount(res), accountId);
  if (!result.ok) return sendDenied(res, result.reason);
  res.json({ profile: result.profile });
}

export async function linkStudent(req: Request, res: Response) {
  const accountId = parseId(req);
  if (!accountId) return sendDenied(res, "NOT_FOUND");
  const studentId = parsePositiveInt(req.body?.studentId);
  if (!studentId) {
    res.status(400).json({ error: "Pick a student to link." });
    return;
  }

  const result = await profileModel.linkStudent(currentAccount(res), accountId, studentId);
  if (!result.ok) return sendDenied(res, result.reason);
  res.json({ profile: result.profile });
}

export async function unlinkStudent(req: Request, res: Response) {
  const accountId = parseId(req);
  if (!accountId) return sendDenied(res, "NOT_FOUND");
  const studentId = parsePositiveInt(req.params.studentId);
  if (!studentId) return sendDenied(res, "NOT_LINKED");

  const result = await profileModel.unlinkStudent(currentAccount(res), accountId, studentId);
  if (!result.ok) return sendDenied(res, result.reason);
  res.json({ profile: result.profile });
}

export async function deactivateProfile(req: Request, res: Response) {
  const accountId = parseId(req);
  if (!accountId) return sendDenied(res, "NOT_FOUND");

  const viewer = currentAccount(res);
  const result = await accountModel.deactivateAccount(viewer, accountId);
  if (!result.ok) return sendDenied(res, result.reason);

  const updated = await profileModel.getProfile(viewer, accountId);
  if (!updated.ok) return sendDenied(res, updated.reason);
  res.json({ profile: updated.profile });
}

// Returns the staff fields if the body has the right types.
function staffBody(req: Request): profileModel.StaffProfileInput | null {
  const { firstName, lastName, email, site, team } = req.body ?? {};
  const role = pick(req.body?.role, ROLES);
  const texts = [firstName, lastName, email, site, team];
  if (!role || !texts.every((value) => typeof value === "string")) return null;
  return { role, firstName, lastName, email, site, team };
}

const BAD_STAFF = "Role, first name, last name, email, site and team are required.";

export async function createStaffProfile(req: Request, res: Response) {
  const input = staffBody(req);
  if (!input) {
    res.status(400).json({ error: BAD_STAFF });
    return;
  }

  sendEditResult(res, await profileModel.createStaffProfile(currentAccount(res), input), 201);
}

export async function updateStaffProfile(req: Request, res: Response) {
  const accountId = parseId(req);
  if (!accountId) return sendDenied(res, "NOT_FOUND");
  const input = staffBody(req);
  if (!input) {
    res.status(400).json({ error: BAD_STAFF });
    return;
  }

  sendEditResult(res, await profileModel.updateStaffProfile(currentAccount(res), accountId, input));
}
