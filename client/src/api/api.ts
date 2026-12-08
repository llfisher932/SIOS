// Same-origin by default: Vercel and the Vite dev proxy both route /api/* to the server.
const API_URL = `${import.meta.env.VITE_API_URL ?? ""}/api`;

import type {FormTemplate} from "../components/formTemplate/FormInterfaces.tsx";

export type Account = {
  id: number;
  type: "STAFF" | "PARENT";
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: StaffRole | null; // staff only
  mustChangePassword: boolean;
};

export type StaffRole = "STAFF" | "ADMIN" | "SUPER_ADMIN";

export const ROLE_LABELS: Record<StaffRole, string> = {
  STAFF: "Staff",
  ADMIN: "Admin",
  SUPER_ADMIN: "Super Admin",
};

export function canViewOtherProfiles(account: Account): boolean {
  return account.role === "ADMIN" || account.role === "SUPER_ADMIN";
}

export function canCreateStaffProfiles(account: Account): boolean {
  return account.role === "SUPER_ADMIN";
}

// Falls back to email for accounts without a profile.
export function displayName(account: Account): string {
  const name = [account.firstName, account.lastName].filter(Boolean).join(" ");
  return name || account.email;
}

export class ApiError extends Error {
  status: number;
  // Per-field messages from form endpoints, e.g. { email: "That email is already in use." }.
  fieldErrors: Record<string, string>;
  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...options.headers },
      credentials: "include", // send the session cookie
    });
  } catch {
    throw new Error("Couldn't reach the server. Check your connection and try again.");
  }

  let body = null;
  try {
    body = await res.json();
  } catch {
    // no JSON body (e.g. 204)
  }
  if (!res.ok) {
    throw new ApiError(res.status, body?.error ?? "Something went wrong. Please try again.", body?.errors);
  }
  return body as T;
}

export async function login(email: string, password: string): Promise<Account> {
  const { account } = await request<{ account: Account }>("/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return account;
}

export async function getSession(): Promise<Account | null> {
  try {
    const { account } = await request<{ account: Account }>("/login/session");
    return account;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return null;
    throw err;
  }
}

export async function logout(): Promise<void> {
  await request<null>("/login/logout", { method: "POST" });
}

export async function requestPasswordReset(email: string): Promise<string> {
  const { message } = await request<{ message: string }>("/password/forgot", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
  return message;
}

export async function resetPassword(token: string, password: string): Promise<string> {
  const { message } = await request<{ message: string }>("/password/reset", {
    method: "POST",
    body: JSON.stringify({ token, password }),
  });
  return message;
}

// Replaces the temporary password a new staff account starts with.
export async function setNewPassword(password: string): Promise<void> {
  await request<{ account: Account }>("/password/set", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
}

export type AccountStatus = "ACTIVE" | "INACTIVE" | "PENDING";

export type Contact = {
  id: number;
  firstName: string;
  lastName: string;
  relationship: string;
  phone: string;
  authorizedPickup: boolean;
};

// Fields the viewer isn't allowed to see are left out.
export type ParentProfile = {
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

export type LinkedStudent = {
  id: number;
  firstName: string;
  lastName: string;
  grade: string | null;
  program: string;
  site: string;
  status: StudentStatus;
};

export type StaffProfile = {
  kind: "STAFF";
  accountId: number;
  firstName: string;
  lastName: string;
  email: string;
  role: StaffRole;
  site: string | null;
  team: string | null;
  status?: AccountStatus;
};

export type ProfileListItem = {
  accountId: number;
  kind: "PARENT" | "STAFF";
  firstName: string;
  lastName: string;
  email: string;
  role: StaffRole | null;
  site: string | null;
  team: string | null;
  status?: AccountStatus;
};

// Empty values are left off; the server ignores filters the viewer can't use.
export type ProfileFilters = { q: string; type: "" | "PARENT" | "STAFF"; status: "" | AccountStatus };

export async function getMyProfile(): Promise<ParentProfile | StaffProfile> {
  const { profile } = await request<{ profile: ParentProfile | StaffProfile }>("/profiles/me");
  return profile;
}

export async function searchProfiles(filters: ProfileFilters): Promise<ProfileListItem[]> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
  const { profiles } = await request<{ profiles: ProfileListItem[] }>(`/profiles?${params}`);
  return profiles;
}

export async function getProfile(accountId: number): Promise<ParentProfile | StaffProfile> {
  const { profile } = await request<{ profile: ParentProfile | StaffProfile }>(`/profiles/${accountId}`);
  return profile;
}

export type ParentProfileChanges = { email: string; phone: string; address: string };

export async function updateMyParentProfile(changes: ParentProfileChanges): Promise<ParentProfile> {
  const { profile } = await request<{ profile: ParentProfile }>("/profiles/me", {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
  return profile;
}

export type ContactChanges = Omit<Contact, "id">;

// Each responds with the whole profile so the page shows the updated list.
export async function addMyContact(changes: ContactChanges): Promise<ParentProfile> {
  const { profile } = await request<{ profile: ParentProfile }>("/profiles/me/contacts", {
    method: "POST",
    body: JSON.stringify(changes),
  });
  return profile;
}

export async function updateMyContact(contactId: number, changes: ContactChanges): Promise<ParentProfile> {
  const { profile } = await request<{ profile: ParentProfile }>(`/profiles/me/contacts/${contactId}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
  return profile;
}

export async function removeMyContact(contactId: number): Promise<ParentProfile> {
  const { profile } = await request<{ profile: ParentProfile }>(`/profiles/me/contacts/${contactId}`, {
    method: "DELETE",
  });
  return profile;
}

export async function linkStudent(accountId: number, studentId: number): Promise<ParentProfile> {
  const { profile } = await request<{ profile: ParentProfile }>(`/profiles/${accountId}/students`, {
    method: "POST",
    body: JSON.stringify({ studentId }),
  });
  return profile;
}

export async function unlinkStudent(accountId: number, studentId: number): Promise<ParentProfile> {
  const { profile } = await request<{ profile: ParentProfile }>(`/profiles/${accountId}/students/${studentId}`, {
    method: "DELETE",
  });
  return profile;
}

export async function deactivateProfile(accountId: number): Promise<ParentProfile | StaffProfile> {
  const { profile } = await request<{ profile: ParentProfile | StaffProfile }>(`/profiles/${accountId}/deactivate`, {
    method: "POST",
  });
  return profile;
}

// site and team are optional: send "" to leave them blank.
export type StaffProfileInput = {
  role: StaffRole;
  firstName: string;
  lastName: string;
  email: string;
  site: string;
  team: string;
};

// temporaryPassword is only ever returned here. emailSent is false if the welcome email didn't go out.
export type CreatedStaffProfile = { profile: StaffProfile; temporaryPassword: string; emailSent: boolean };

export async function createStaffProfile(input: StaffProfileInput): Promise<CreatedStaffProfile> {
  return request<CreatedStaffProfile>("/profiles/staff", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateStaffProfile(accountId: number, input: StaffProfileInput): Promise<StaffProfile> {
  const { profile } = await request<{ profile: StaffProfile }>(`/profiles/staff/${accountId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return profile;
}

export type StudentStatus = "ACTIVE" | "INACTIVE";

// Programs and sites Team Nitro runs today. The server stores plain strings,
// so changing these lists doesn't break existing students.
export const PROGRAMS = ["Youth MMA", "Little Ninjas", "Teen Mentoring"] as const;
export const SITES = ["Impact", "Zarephath"] as const;
export const GENDERS = ["Female", "Male", "Non-binary", "Prefer not to say"] as const;
export const GRADES = ["K", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"] as const;

export type StudentListItem = {
  id: number;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  grade: string | null;
  program: string;
  site: string;
  status: StudentStatus;
  updatedAt: string;
  attendanceRate: number | null; // last 30 days; null with no classes yet
  parents: Omit<StudentParent, "email">[];
};

export type StudentParent = {
  accountId: number;
  firstName: string;
  lastName: string;
  email: string;
};

export type Student = {
  id: number;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string | null;
  school: string | null;
  grade: string | null;
  program: string;
  site: string;
  enrollmentDate: string;
  status: StudentStatus;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  emergencyContactRelationship: string | null;
  medicalNotes: string | null;
  updatedAt: string;
  parents: StudentParent[];
};

// Dates are "yyyy-mm-dd"; phones are 10 digits, no formatting.
export type StudentInput = {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  school: string;
  grade: string;
  program: string;
  site: string;
  enrollmentDate: string;
  status: StudentStatus;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelationship: string;
  medicalNotes: string;
  parentAccountIds: number[];
};

// attendance "LOW" keeps only students under the attendance threshold.
export type StudentFilters = {
  q: string;
  program: string;
  site: string;
  status: "" | StudentStatus;
  attendance: "" | "LOW";
};

export function canManageStudents(account: Account): boolean {
  return account.role === "ADMIN" || account.role === "SUPER_ADMIN";
}

export function canLinkStudents(account: Account): boolean {
  return account.role === "SUPER_ADMIN";
}

// "S-00042" — the Student ID shown everywhere in the UI.
export function displayStudentId(id: number): string {
  return `S-${String(id).padStart(5, "0")}`;
}

export function studentAge(dateOfBirth: string): number {
  const dob = new Date(`${dateOfBirth.slice(0, 10)}T00:00:00`);
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  if (now.getMonth() < dob.getMonth() || (now.getMonth() === dob.getMonth() && now.getDate() < dob.getDate())) age--;
  return age;
}

export async function searchStudents(filters: StudentFilters): Promise<StudentListItem[]> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
  const { students } = await request<{ students: StudentListItem[] }>(`/students?${params}`);
  return students;
}

export async function getStudent(id: number): Promise<Student> {
  const { student } = await request<{ student: Student }>(`/students/${id}`);
  return student;
}

// A 409 means another student has the same name and date of birth;
// pass allowDuplicate after the admin confirms (see use case 3.4.2).
export async function updateStudent(id: number, input: StudentInput, allowDuplicate = false): Promise<Student> {
  const { student } = await request<{ student: Student }>(`/students/${id}`, {
    method: "PUT",
    body: JSON.stringify({ ...input, allowDuplicate }),
  });
  return student;
}

// Archives the student; a super admin can restore them later.
export async function deleteStudent(id: number): Promise<void> {
  await request<null>(`/students/${id}`, { method: "DELETE" });
}

export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";

export const ATTENDANCE_STATUSES: { value: AttendanceStatus; label: string }[] = [
  { value: "PRESENT", label: "Present" },
  { value: "ABSENT", label: "Absent" },
  { value: "LATE", label: "Late" },
  { value: "EXCUSED", label: "Excused" },
];

// Matches the server; students under it are highlighted.
export const ATTENDANCE_THRESHOLD = 0.75;

export function isLowAttendance(rate: number | null): boolean {
  return rate !== null && rate < ATTENDANCE_THRESHOLD;
}

export type RosterEntry = {
  studentId: number;
  firstName: string;
  lastName: string;
  status: AttendanceStatus | null; // null until marked for this date
  note: string | null;
  rate: number | null; // last 30 days
};

// A class is a program at a site on one day. date is "yyyy-mm-dd".
export type ClassSelection = { date: string; program: string; site: string };

export type AttendanceEntry = { studentId: number; status: AttendanceStatus; note: string };

export async function getRoster(selection: ClassSelection): Promise<RosterEntry[]> {
  const params = new URLSearchParams(selection);
  const { roster } = await request<{ roster: RosterEntry[] }>(`/attendance?${params}`);
  return roster;
}

export async function saveAttendance(selection: ClassSelection, entries: AttendanceEntry[]): Promise<RosterEntry[]> {
  const { roster } = await request<{ roster: RosterEntry[] }>("/attendance", {
    method: "PUT",
    body: JSON.stringify({ ...selection, entries }),
  });
  return roster;
}

export type CreatedFormTemplate = {
  title: string;
  description: string;
};

export async function getFormTemplate(id: number): Promise<FormTemplate> {
  const formTemplate = await request<FormTemplate>(`/formTemplates/manager/${id}`);
  return formTemplate;
}

export async function getAllForms(): Promise<FormTemplate[]> {
  const formTemplates = await request<FormTemplate[]>(`/formTemplates`);
  return formTemplates;
}

export async function updateFormTemplate(id: number, template: FormTemplate): Promise<FormTemplate> {
  return request<FormTemplate>(`/formTemplates/manager/${id}`, {
    method: "PUT",
    body: JSON.stringify(template),
    headers: {
      "Content-Type": "application/json",
    },
  });
}

export async function createFormTemplate(template: CreatedFormTemplate): Promise<FormTemplate> {
  return request<FormTemplate>(`/formTemplates`, {
    method: "POST",
    body: JSON.stringify(template),
    headers: {
      "Content-Type": "application/json",
    },
  });
}
export async function deleteFormTemplate(id: number) {
  return request<FormTemplate>(`/formTemplates/${id}`, {
    method: "DELETE",
  });
}

export type FormResponseQuestion = {
  id: number;
  formResponseID: number;
  questionText: string;
  answerText: string;
}

export type STATUS = "PENDING" | "READ" | "UNREAD" | "URGENT" | "REVISIT" | "CONFIRMED" | "DENIED"

export type FormResponse = {
  id: number;
  title: string;
  status: STATUS;
  assignedName: string;
  assignedAt: string;
  completedAt: string;
  userID: number;
  formResponseQuestions: FormResponseQuestion[]
};

export type FormResponsePreview = {
  id: number;
  title: string;
  status: STATUS;
  assignedName: string;
  assignedAt: string;
  completedAt: string;
  userID: number;
};

export type formResponseFilters = { 
  q: string; 
  status: "" | STATUS; 
  sort: "" | "STATUS" | "NAME" | "DATE";
};

export async function getFormResponse(id: number): Promise<FormResponse> {
  const formResponse = await request<FormResponse>(`/formResponse/${id}`);
  return formResponse;
}

export async function deleteFormResponse(id: number) {
  return request<FormResponse>(`/formResponse/${id}`, {
    method: "DELETE",
  });
}

export async function tagFormResponse(id: number, status: STATUS): Promise<FormTemplate> {
  return request<FormTemplate>(`/formResponse/${id}`, {
    method: "PATCH",
    body: "{ \"status\": \""+status+"\" }",
    headers: {
      "Content-Type": "application/json",
    }
  });
}

export async function searchFormResponses(filters: formResponseFilters): Promise<FormResponsePreview[]> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
  const { formResponses } = await request<{ formResponses: FormResponsePreview[] }>(`/formResponse?${params}`);
  return formResponses;
}