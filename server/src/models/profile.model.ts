import prisma from "../db.js";
import { Prisma } from "../generated/prisma/client.js";
import type {
  AccountStatus,
  AccountType,
  StaffRole,
  StudentStatus,
} from "../generated/prisma/client.js";
import { createAccount, normalizeEmail } from "./account.model.js";
import { canLinkStudents } from "./student.model.js";
import { generateTemporaryPassword, hashPassword } from "../auth/password.js";
import { sendStaffWelcomeEmail } from "../mail/mailer.js";
import type { AccountSummary } from "./account.model.js";

// Who is looking decides which fields come back:
//   SELF        your own profile (no status)
//   ADMIN       admin viewing a parent (no address or status)
//   SUPER_ADMIN everything
type ViewLevel = "SELF" | "ADMIN" | "SUPER_ADMIN";

type Contact = {
  id: number;
  firstName: string;
  lastName: string;
  relationship: string;
  phone: string;
  authorizedPickup: boolean;
};

type LinkedStudent = {
  id: number;
  firstName: string;
  lastName: string;
  grade: string | null;
  program: string;
  site: string;
  status: StudentStatus;
};

export type ParentProfileView = {
  kind: "PARENT";
  accountId: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  address?: string | null;
  status?: AccountStatus;
  contacts: Contact[];
  students: LinkedStudent[];
};

export type StaffProfileView = {
  kind: "STAFF";
  accountId: number;
  firstName: string;
  lastName: string;
  email: string;
  role: StaffRole;
  site: string | null;
  team: string | null;
  status?: AccountStatus; // super admins only
};

export type ProfileListItem = {
  accountId: number;
  kind: AccountType;
  firstName: string;
  lastName: string;
  email: string;
  role: StaffRole | null;
  site: string | null;
  team: string | null;
  status?: AccountStatus; // super admins only
};

export type ProfileFilters = {
  q: string | undefined;
  type: AccountType | undefined;
  status: AccountStatus | undefined;
};

type Denied = { ok: false; reason: "FORBIDDEN" | "NOT_FOUND" };

export type ParentProfileChanges = {
  email: string;
  phone: string;
  address: string;
};

export type ContactChanges = {
  firstName: string;
  lastName: string;
  relationship: string;
  phone: string;
  authorizedPickup: boolean;
};

// Undefined means the field is fine; JSON leaves it out.
type FieldErrors<T = ParentProfileChanges> = Partial<
  Record<keyof T, string | undefined>
>;

const contactSelect = {
  id: true,
  firstName: true,
  lastName: true,
  relationship: true,
  phone: true,
  authorizedPickup: true,
} as const;

const linkedStudentSelect = {
  id: true,
  firstName: true,
  lastName: true,
  grade: true,
  program: true,
  site: true,
  status: true,
} as const;

const accountSelect = {
  email: true,
  status: true,
  deactivatedEmail: true,
} as const;

// Deactivation frees the email for reuse, but the profile still shows the old one.
function displayEmail(account: {
  email: string;
  deactivatedEmail: string | null;
}): string {
  return account.deactivatedEmail ?? account.email;
}

function viewerRole(viewer: AccountSummary): StaffRole | null {
  return viewer.type === "STAFF" ? viewer.role : null;
}

export function canViewOtherProfiles(viewer: AccountSummary): boolean {
  const role = viewerRole(viewer);
  return role === "ADMIN" || role === "SUPER_ADMIN";
}

async function findParentProfile(
  accountId: number,
  level: ViewLevel,
): Promise<ParentProfileView | null> {
  const profile = await prisma.parentProfile.findUnique({
    where: { accountId },
    select: {
      firstName: true,
      lastName: true,
      phone: true,
      address: true,
      account: { select: accountSelect },
      contacts: { select: contactSelect, orderBy: { createdAt: "asc" } },
      // Archived students are hidden everywhere.
      students: {
        where: { student: { archivedAt: null } },
        select: { student: { select: linkedStudentSelect } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!profile) return null;

  return {
    kind: "PARENT",
    accountId,
    firstName: profile.firstName,
    lastName: profile.lastName,
    email: displayEmail(profile.account),
    phone: profile.phone,
    ...(level !== "ADMIN" && { address: profile.address }),
    ...(level === "SUPER_ADMIN" && { status: profile.account.status }),
    contacts: profile.contacts,
    students: profile.students.map((link) => link.student),
  };
}

async function findStaffProfile(
  accountId: number,
  level: "SELF" | "SUPER_ADMIN",
): Promise<StaffProfileView | null> {
  const profile = await prisma.staffProfile.findUnique({
    where: { accountId },
    select: {
      firstName: true,
      lastName: true,
      role: true,
      site: true,
      team: true,
      account: { select: accountSelect },
    },
  });
  if (!profile) return null;

  const { account, ...rest } = profile;
  return {
    kind: "STAFF",
    accountId,
    ...rest,
    email: displayEmail(account),
    ...(level === "SUPER_ADMIN" && { status: account.status }),
  };
}

export async function getOwnProfile(
  viewer: AccountSummary,
): Promise<
  { ok: true; profile: ParentProfileView | StaffProfileView } | Denied
> {
  const profile =
    viewer.type === "PARENT"
      ? await findParentProfile(viewer.id, "SELF")
      : await findStaffProfile(viewer.id, "SELF");
  return profile ? { ok: true, profile } : { ok: false, reason: "NOT_FOUND" };
}

// Every word must match the email or a first/last name, so "pat par" finds Pat Parent.
function matchesTerm(term: string): Prisma.AccountWhereInput {
  const contains = { contains: term, mode: "insensitive" } as const;
  return {
    OR: [
      { email: contains },
      { deactivatedEmail: contains },
      {
        parentProfile: {
          OR: [{ firstName: contains }, { lastName: contains }],
        },
      },
      {
        staffProfile: { OR: [{ firstName: contains }, { lastName: contains }] },
      },
    ],
  };
}

// Admins search parents only, without status; super admins search everyone and can filter.
// Deactivated profiles only appear when that status is asked for.
export async function searchProfiles(
  viewer: AccountSummary,
  filters: ProfileFilters,
): Promise<{ ok: true; profiles: ProfileListItem[] } | Denied> {
  if (!canViewOtherProfiles(viewer)) return { ok: false, reason: "FORBIDDEN" };
  const superAdmin = viewerRole(viewer) === "SUPER_ADMIN";
  const type = superAdmin ? filters.type : "PARENT";
  const status = superAdmin ? filters.status : undefined;
  const terms = filters.q?.trim().split(/\s+/).filter(Boolean) ?? [];

  const accounts = await prisma.account.findMany({
    where: {
      ...(type && { type }),
      status: status ?? { not: "INACTIVE" },
      AND: terms.map(matchesTerm),
    },
    select: {
      id: true,
      type: true,
      email: true,
      status: true,
      deactivatedEmail: true,
      parentProfile: { select: { firstName: true, lastName: true } },
      staffProfile: {
        select: {
          firstName: true,
          lastName: true,
          role: true,
          site: true,
          team: true,
        },
      },
    },
  });

  const profiles = accounts.flatMap((a): ProfileListItem[] => {
    const profile = a.type === "PARENT" ? a.parentProfile : a.staffProfile;
    if (!profile) return [];
    return [
      {
        accountId: a.id,
        kind: a.type,
        firstName: profile.firstName,
        lastName: profile.lastName,
        email: displayEmail(a),
        role: a.staffProfile?.role ?? null,
        site: a.staffProfile?.site ?? null,
        team: a.staffProfile?.team ?? null,
        ...(superAdmin && { status: a.status }),
      },
    ];
  });
  profiles.sort(
    (x, y) =>
      x.lastName.localeCompare(y.lastName) ||
      x.firstName.localeCompare(y.firstName),
  );
  return { ok: true, profiles };
}

export async function getProfile(
  viewer: AccountSummary,
  accountId: number,
): Promise<
  { ok: true; profile: ParentProfileView | StaffProfileView } | Denied
> {
  if (!canViewOtherProfiles(viewer)) return { ok: false, reason: "FORBIDDEN" };
  const role = viewerRole(viewer);

  const account = await prisma.account.findUnique({
    where: { id: accountId },
    select: { type: true },
  });
  if (!account) return { ok: false, reason: "NOT_FOUND" };

  if (account.type === "STAFF") {
    if (role !== "SUPER_ADMIN") return { ok: false, reason: "FORBIDDEN" };
    const profile = await findStaffProfile(accountId, "SUPER_ADMIN");
    return profile ? { ok: true, profile } : { ok: false, reason: "NOT_FOUND" };
  }

  const profile = await findParentProfile(
    accountId,
    role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "ADMIN",
  );
  return profile ? { ok: true, profile } : { ok: false, reason: "NOT_FOUND" };
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_ADDRESS_LENGTH = 200;
const EMAIL_TAKEN = "That email is already in use.";

// accountId is the account being edited; leave it out for a new account.
async function checkEmail(
  email: string,
  accountId?: number,
): Promise<string | undefined> {
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return "Enter a valid email address, like name@example.com.";
  }
  const owner = await prisma.account.findUnique({
    where: { email },
    select: { id: true },
  });
  if (owner !== null && owner.id !== accountId) return EMAIL_TAKEN;
}

function isEmailConflict(err: unknown): boolean {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002"
  );
}

// Accepts any formatting, e.g. (555) 123-4567 or +1 555 123 4567. Empty clears it.
function parsePhone(input: string): string | null | undefined {
  const digits = input.replace(/\D/g, "");
  if (!digits) return null;
  const local =
    digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  return local.length === 10 ? local : undefined;
}

// Who may edit which parent profile. For now, only the parent themselves.
function canEditParentProfile(
  viewer: AccountSummary,
  accountId: number,
): boolean {
  return viewer.type === "PARENT" && viewer.id === accountId;
}

// Email, phone and address. Name changes go through staff.
export async function updateParentProfile(
  viewer: AccountSummary,
  accountId: number,
  changes: ParentProfileChanges,
): Promise<
  | { ok: true; profile: ParentProfileView }
  | { ok: false; reason: "INVALID"; errors: FieldErrors }
  | Denied
> {
  if (!canEditParentProfile(viewer, accountId)) {
    return { ok: false, reason: "FORBIDDEN" };
  }

  const email = normalizeEmail(changes.email);
  const phone = parsePhone(changes.phone);
  const address = changes.address.trim() || null;

  // Check every field before saving so all problems are reported together.
  const errors: FieldErrors = {};
  const emailError = await checkEmail(email, accountId);
  if (emailError) errors.email = emailError;
  if (phone === undefined) errors.phone = "Enter a 10-digit phone number.";
  if (address && address.length > MAX_ADDRESS_LENGTH) {
    errors.address = `Keep the address under ${MAX_ADDRESS_LENGTH} characters.`;
  }
  if (Object.keys(errors).length)
    return { ok: false, reason: "INVALID", errors };

  try {
    await prisma.account.update({
      where: { id: accountId },
      data: {
        email,
        parentProfile: { update: { phone: phone ?? null, address } },
      },
    });
  } catch (err) {
    // Someone claimed the email between the check above and this save.
    if (isEmailConflict(err)) {
      return { ok: false, reason: "INVALID", errors: { email: EMAIL_TAKEN } };
    }
    throw err;
  }

  const profile = await findParentProfile(accountId, "SELF");
  return profile ? { ok: true, profile } : { ok: false, reason: "NOT_FOUND" };
}

type ContactResult =
  | { ok: true; profile: ParentProfileView }
  | { ok: false; reason: "INVALID"; errors: FieldErrors<ContactChanges> }
  | { ok: false; reason: "CONTACT_NOT_FOUND" }
  | Denied;

const MAX_CONTACT_TEXT = 50;

// Returns the problem with a required text field, if any.
function checkText(value: string, missing: string): string | undefined {
  if (!value) return missing;
  if (value.length > MAX_CONTACT_TEXT) {
    return `Keep this under ${MAX_CONTACT_TEXT} characters.`;
  }
}

// Checks every field together so all problems come back at once.
function parseContact(changes: ContactChanges) {
  const data = {
    firstName: changes.firstName.trim(),
    lastName: changes.lastName.trim(),
    relationship: changes.relationship.trim(),
    phone: parsePhone(changes.phone),
    authorizedPickup: changes.authorizedPickup,
  };

  const errors: FieldErrors<ContactChanges> = {
    firstName: checkText(data.firstName, "Enter a first name."),
    lastName: checkText(data.lastName, "Enter a last name."),
    relationship: checkText(data.relationship, "Enter the relationship."),
    phone: data.phone ? undefined : "Enter a 10-digit phone number.",
  };
  const { phone } = data;
  if (Object.values(errors).some(Boolean) || !phone) return { errors };
  return { data: { ...data, phone } };
}

// The parent's profile id, if the viewer may edit their contacts.
async function editableParentProfileId(
  viewer: AccountSummary,
  accountId: number,
): Promise<number | Denied> {
  if (!canEditParentProfile(viewer, accountId)) {
    return { ok: false, reason: "FORBIDDEN" };
  }
  const profile = await prisma.parentProfile.findUnique({
    where: { accountId },
    select: { id: true },
  });
  return profile ? profile.id : { ok: false, reason: "NOT_FOUND" };
}

async function contactResult(accountId: number): Promise<ContactResult> {
  const profile = await findParentProfile(accountId, "SELF");
  return profile ? { ok: true, profile } : { ok: false, reason: "NOT_FOUND" };
}

export async function addContact(
  viewer: AccountSummary,
  accountId: number,
  changes: ContactChanges,
): Promise<ContactResult> {
  const parentProfileId = await editableParentProfileId(viewer, accountId);
  if (typeof parentProfileId !== "number") return parentProfileId;

  const parsed = parseContact(changes);
  if (!parsed.data) {
    return { ok: false, reason: "INVALID", errors: parsed.errors };
  }

  await prisma.contact.create({ data: { ...parsed.data, parentProfileId } });
  return contactResult(accountId);
}

// The parentProfileId condition keeps one parent from touching another's contacts.
export async function updateContact(
  viewer: AccountSummary,
  accountId: number,
  contactId: number,
  changes: ContactChanges,
): Promise<ContactResult> {
  const parentProfileId = await editableParentProfileId(viewer, accountId);
  if (typeof parentProfileId !== "number") return parentProfileId;

  const parsed = parseContact(changes);
  if (!parsed.data) {
    return { ok: false, reason: "INVALID", errors: parsed.errors };
  }

  const { count } = await prisma.contact.updateMany({
    where: { id: contactId, parentProfileId },
    data: parsed.data,
  });
  if (!count) return { ok: false, reason: "CONTACT_NOT_FOUND" };
  return contactResult(accountId);
}

export async function removeContact(
  viewer: AccountSummary,
  accountId: number,
  contactId: number,
): Promise<ContactResult> {
  const parentProfileId = await editableParentProfileId(viewer, accountId);
  if (typeof parentProfileId !== "number") return parentProfileId;

  const { count } = await prisma.contact.deleteMany({
    where: { id: contactId, parentProfileId },
  });
  if (!count) return { ok: false, reason: "CONTACT_NOT_FOUND" };
  return contactResult(accountId);
}

export async function linkStudent(
  viewer: AccountSummary,
  accountId: number,
  studentId: number,
): Promise<
  | { ok: true; profile: ParentProfileView }
  | { ok: false; reason: "STUDENT_NOT_FOUND" | "PARENT_INACTIVE" }
  | Denied
> {
  if (!canLinkStudents(viewer)) return { ok: false, reason: "FORBIDDEN" };

  const parent = await prisma.parentProfile.findUnique({
    where: { accountId },
    select: { account: { select: { status: true } } },
  });
  if (!parent) return { ok: false, reason: "NOT_FOUND" };
  if (parent.account.status === "INACTIVE") {
    return { ok: false, reason: "PARENT_INACTIVE" };
  }

  const student = await prisma.student.findFirst({
    where: { id: studentId, archivedAt: null },
    select: { id: true },
  });
  if (!student) return { ok: false, reason: "STUDENT_NOT_FOUND" };

  // Linking an already linked student changes nothing.
  await prisma.studentParentLink.upsert({
    where: {
      studentId_parentAccountId: { studentId, parentAccountId: accountId },
    },
    update: {},
    create: { studentId, parentAccountId: accountId },
  });

  const profile = await findParentProfile(accountId, "SUPER_ADMIN");
  return profile ? { ok: true, profile } : { ok: false, reason: "NOT_FOUND" };
}

export async function unlinkStudent(
  viewer: AccountSummary,
  accountId: number,
  studentId: number,
): Promise<
  | { ok: true; profile: ParentProfileView }
  | { ok: false; reason: "NOT_LINKED" }
  | Denied
> {
  if (!canLinkStudents(viewer)) return { ok: false, reason: "FORBIDDEN" };

  const { count } = await prisma.studentParentLink.deleteMany({
    where: { studentId, parentAccountId: accountId },
  });
  if (!count) return { ok: false, reason: "NOT_LINKED" };

  const profile = await findParentProfile(accountId, "SUPER_ADMIN");
  return profile ? { ok: true, profile } : { ok: false, reason: "NOT_FOUND" };
}

export type StaffProfileInput = {
  role: StaffRole;
  firstName: string;
  lastName: string;
  email: string;
  site: string;
  team: string;
};

type InvalidStaff = {
  ok: false;
  reason: "INVALID";
  errors: FieldErrors<StaffProfileInput>;
};

export function canCreateStaffProfiles(viewer: AccountSummary): boolean {
  return viewerRole(viewer) === "SUPER_ADMIN";
}

// Site and team are optional.
function checkOptionalText(value: string | null): string | undefined {
  return value === null ? undefined : checkText(value, "");
}

// accountId is the account being edited; leave it out for a new account.
async function parseStaff(input: StaffProfileInput, accountId?: number) {
  const data = {
    role: input.role,
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    email: normalizeEmail(input.email),
    site: input.site.trim() || null,
    team: input.team.trim() || null,
  };
  const errors: FieldErrors<StaffProfileInput> = {
    firstName: checkText(data.firstName, "Enter a first name."),
    lastName: checkText(data.lastName, "Enter a last name."),
    email: await checkEmail(data.email, accountId),
    site: checkOptionalText(data.site),
    team: checkOptionalText(data.team),
  };
  return Object.values(errors).some(Boolean) ? { errors } : { data };
}

// The account gets a temporary password, which is emailed to the new staff member and
// returned once for the super admin to pass on. They must replace it when they first sign in.
export async function createStaffProfile(
  viewer: AccountSummary,
  input: StaffProfileInput,
): Promise<
  | {
      ok: true;
      profile: StaffProfileView;
      temporaryPassword: string;
      emailSent: boolean;
    }
  | InvalidStaff
  | Denied
> {
  if (!canCreateStaffProfiles(viewer)) {
    return { ok: false, reason: "FORBIDDEN" };
  }

  const { data, errors } = await parseStaff(input);
  if (!data) return { ok: false, reason: "INVALID", errors };
  const { email, ...profileData } = data;

  const temporaryPassword = generateTemporaryPassword();
  let accountId: number;
  try {
    ({ id: accountId } = await createAccount({
      type: "STAFF",
      email,
      passwordHash: await hashPassword(temporaryPassword),
      status: "ACTIVE",
      mustChangePassword: true,
      profile: profileData,
    }));
  } catch (err) {
    if (isEmailConflict(err)) {
      return { ok: false, reason: "INVALID", errors: { email: EMAIL_TAKEN } };
    }
    throw err;
  }

  const emailSent = await sendStaffWelcomeEmail(
    email,
    data.firstName,
    temporaryPassword,
    `staff-welcome/${accountId}`,
  );
  const profile = await findStaffProfile(accountId, "SUPER_ADMIN");
  return profile
    ? { ok: true, profile, temporaryPassword, emailSent }
    : { ok: false, reason: "NOT_FOUND" };
}

// Super admins edit other staff, not themselves, so there's always a super admin left.
function canEditStaffProfile(
  viewer: AccountSummary,
  accountId: number,
): boolean {
  return viewerRole(viewer) === "SUPER_ADMIN" && viewer.id !== accountId;
}

export async function updateStaffProfile(
  viewer: AccountSummary,
  accountId: number,
  input: StaffProfileInput,
): Promise<
  | { ok: true; profile: StaffProfileView }
  | InvalidStaff
  | { ok: false; reason: "STAFF_INACTIVE" }
  | Denied
> {
  if (!canEditStaffProfile(viewer, accountId)) {
    return { ok: false, reason: "FORBIDDEN" };
  }

  const account = await prisma.account.findUnique({
    where: { id: accountId, type: "STAFF" },
    select: { status: true },
  });
  if (!account) return { ok: false, reason: "NOT_FOUND" };
  if (account.status === "INACTIVE") {
    return { ok: false, reason: "STAFF_INACTIVE" };
  }

  const { data, errors } = await parseStaff(input, accountId);
  if (!data) return { ok: false, reason: "INVALID", errors };
  const { email, ...profileData } = data;

  try {
    await prisma.account.update({
      // The status condition stops a simultaneous deactivation from getting its email back.
      where: { id: accountId, status: { not: "INACTIVE" } },
      data: { email, staffProfile: { update: profileData } },
    });
  } catch (err) {
    if (isEmailConflict(err)) {
      return { ok: false, reason: "INVALID", errors: { email: EMAIL_TAKEN } };
    }
    throw err;
  }

  const profile = await findStaffProfile(accountId, "SUPER_ADMIN");
  return profile ? { ok: true, profile } : { ok: false, reason: "NOT_FOUND" };
}
