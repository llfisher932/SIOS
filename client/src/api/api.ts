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

// Permanent. Returns the updated profile.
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

export async function deactivateProfile(accountId: number): Promise<ParentProfile | StaffProfile> {
  const { profile } = await request<{ profile: ParentProfile | StaffProfile }>(`/profiles/${accountId}/deactivate`, {
    method: "POST",
  });
  return profile;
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

// Form Responses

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