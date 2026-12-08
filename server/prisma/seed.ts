// Test data for local development, so every screen has something to show. Run with: npx prisma db seed
// Safe to rerun: it resets only the records it owns (accounts by email, students by name and birth date,
// form templates by title) and leaves everything else alone. Every account's password is "password".
// Test-only credentials: never reuse this password anywhere real.
import prisma from "../src/db.js";
import { hashPassword } from "../src/auth/password.js";
import { deactivateAccount } from "../src/models/account.model.js";
import type {
  AccountStatus,
  AttendanceStatus,
  FormResponseStatus,
  StaffRole,
  StudentStatus,
} from "../src/generated/prisma/client.js";

const passwordHash = await hashPassword("password");

const date = (value: string) => new Date(`${value}T00:00:00.000Z`);
const daysAgo = (days: number) => {
  const day = new Date();
  day.setUTCHours(0, 0, 0, 0);
  day.setUTCDate(day.getUTCDate() - days);
  return day;
};

// Staff

type StaffSeed = {
  email: string;
  firstName: string;
  lastName: string;
  role: StaffRole;
  site: string | null;
  team: string | null;
  // Still on the temporary password, to try the first sign-in.
  mustChangePassword?: boolean;
};

const staff: StaffSeed[] = [
  { email: "staff@sios.test", firstName: "Sam", lastName: "Staff", role: "STAFF", site: "Impact", team: "Sierra" },
  { email: "coach.okafor@sios.test", firstName: "Daniel", lastName: "Okafor", role: "STAFF", site: "Impact", team: "Sierra" },
  { email: "coach.rivera@sios.test", firstName: "Maya", lastName: "Rivera", role: "STAFF", site: "Zarephath", team: "Bravo" },
  { email: "admin@sios.test", firstName: "Alex", lastName: "Admin", role: "ADMIN", site: "Impact", team: null },
  { email: "admin.zarephath@sios.test", firstName: "Priya", lastName: "Nair", role: "ADMIN", site: "Zarephath", team: null },
  { email: "superadmin@sios.test", firstName: "Sky", lastName: "Superadmin", role: "SUPER_ADMIN", site: null, team: null },
  { email: "new.hire@sios.test", firstName: "Nora", lastName: "Newhire", role: "STAFF", site: "Impact", team: "Sierra", mustChangePassword: true },
];

const accountIds = new Map<string, number>();
const accountId = (email: string) => {
  const id = accountIds.get(email);
  if (id === undefined) throw new Error(`Seed references unknown account ${email}`);
  return id;
};

for (const { email, mustChangePassword = false, ...profile } of staff) {
  const account = await prisma.account.upsert({
    where: { email },
    update: { type: "STAFF", status: "ACTIVE", passwordHash, mustChangePassword, staffProfile: { upsert: { create: profile, update: profile } } },
    create: { email, type: "STAFF", status: "ACTIVE", passwordHash, mustChangePassword, staffProfile: { create: profile } },
    select: { id: true },
  });
  accountIds.set(email, account.id);
}
console.log(`Seeded ${staff.length} staff accounts`);

// Parents

type ContactSeed = {
  firstName: string;
  lastName: string;
  relationship: string;
  phone: string;
  authorizedPickup: boolean;
};

type ParentSeed = {
  email: string;
  status: AccountStatus;
  firstName: string;
  lastName: string;
  phone: string | null;
  address: string | null;
  contacts: ContactSeed[];
};

const parents: ParentSeed[] = [
  {
    email: "parent@sios.test",
    status: "ACTIVE",
    firstName: "Pat",
    lastName: "Parent",
    phone: "5551234567",
    address: "111 Somewhere Blvd, Springfield, IL 62701",
    contacts: [
      { firstName: "Jordan", lastName: "Parent", relationship: "Dad", phone: "5552345678", authorizedPickup: true },
      { firstName: "Rose", lastName: "Parent", relationship: "Grandma", phone: "5553456789", authorizedPickup: false },
    ],
  },
  {
    email: "maria.smith@sios.test",
    status: "ACTIVE",
    firstName: "Maria",
    lastName: "Smith",
    phone: "9045550142",
    address: "42 Elm St, Somerset, NJ 08873",
    contacts: [
      { firstName: "Helen", lastName: "Ortiz", relationship: "Aunt", phone: "9045550199", authorizedPickup: true },
    ],
  },
  {
    email: "david.smith@sios.test",
    status: "ACTIVE",
    firstName: "David",
    lastName: "Smith",
    phone: "9045550143",
    address: "42 Elm St, Somerset, NJ 08873",
    contacts: [],
  },
  {
    email: "dana.brown@sios.test",
    status: "ACTIVE",
    firstName: "Dana",
    lastName: "Brown",
    phone: "5559876543",
    address: "8 Mill Rd, Zarephath, NJ 08890",
    contacts: [
      { firstName: "Keith", lastName: "Brown", relationship: "Uncle", phone: "5559876500", authorizedPickup: true },
      { firstName: "Ann", lastName: "Lewis", relationship: "Neighbor", phone: "5559876511", authorizedPickup: false },
    ],
  },
  {
    email: "erin.wilson@sios.test",
    status: "ACTIVE",
    firstName: "Erin",
    lastName: "Wilson",
    phone: "7325550110",
    address: "300 Hamilton St, New Brunswick, NJ 08901",
    contacts: [
      { firstName: "Gary", lastName: "Wilson", relationship: "Grandpa", phone: "7325550111", authorizedPickup: true },
    ],
  },
  {
    email: "chris.moore@sios.test",
    status: "ACTIVE",
    firstName: "Chris",
    lastName: "Moore",
    phone: "7325550120",
    address: "19 Oak Ave, Bound Brook, NJ 08805",
    contacts: [],
  },
  {
    email: "lucia.garcia@sios.test",
    status: "ACTIVE",
    firstName: "Lucia",
    lastName: "Garcia",
    phone: "7325550130",
    address: "77 River Rd, Piscataway, NJ 08854",
    contacts: [
      { firstName: "Mateo", lastName: "Garcia", relationship: "Dad", phone: "7325550131", authorizedPickup: true },
      { firstName: "Rosa", lastName: "Diaz", relationship: "Grandma", phone: "7325550132", authorizedPickup: true },
    ],
  },
  {
    email: "kim.nguyen@sios.test",
    status: "ACTIVE",
    firstName: "Kim",
    lastName: "Nguyen",
    phone: "7325550140",
    address: "5 Church St, Zarephath, NJ 08890",
    contacts: [
      { firstName: "Bao", lastName: "Nguyen", relationship: "Dad", phone: "7325550141", authorizedPickup: true },
    ],
  },
  {
    email: "tasha.williams@sios.test",
    status: "ACTIVE",
    firstName: "Tasha",
    lastName: "Williams",
    phone: "7325550150",
    address: "210 Main St, Somerville, NJ 08876",
    contacts: [
      { firstName: "Denise", lastName: "Williams", relationship: "Grandma", phone: "7325550151", authorizedPickup: true },
    ],
  },
  // No phone or address, to show how missing details look.
  {
    email: "omar.haddad@sios.test",
    status: "ACTIVE",
    firstName: "Omar",
    lastName: "Haddad",
    phone: null,
    address: null,
    contacts: [],
  },
  { email: "pending@sios.test", status: "PENDING", firstName: "Penny", lastName: "Pending", phone: "7325550160", address: null, contacts: [] },
  { email: "jamal.carter@sios.test", status: "PENDING", firstName: "Jamal", lastName: "Carter", phone: "7325550170", address: "9 Pine Ct, Manville, NJ 08835", contacts: [] },
  { email: "inactive@sios.test", status: "INACTIVE", firstName: "Ian", lastName: "Inactive", phone: null, address: null, contacts: [] },
];

for (const { email, status, contacts, ...profile } of parents) {
  const account = await prisma.account.upsert({
    where: { email },
    update: {
      type: "PARENT",
      status,
      passwordHash,
      deactivatedEmail: null,
      deactivatedAt: null,
      parentProfile: { upsert: { create: profile, update: profile } },
    },
    create: { email, type: "PARENT", status, passwordHash, parentProfile: { create: profile } },
    select: { id: true },
  });
  await prisma.parentProfile.update({
    where: { accountId: account.id },
    data: { contacts: { deleteMany: {}, create: contacts } },
  });
  accountIds.set(email, account.id);
}

// Deactivated through the app's own deactivation, so it looks exactly like the real thing.
const FORMER_EMAIL = "former.parent@sios.test";
let former = await prisma.account.findFirst({
  where: { OR: [{ email: FORMER_EMAIL }, { deactivatedEmail: FORMER_EMAIL }] },
  select: { id: true, status: true },
});
former ??= await prisma.account.create({
  data: {
    email: FORMER_EMAIL,
    type: "PARENT",
    status: "ACTIVE",
    passwordHash,
    parentProfile: { create: { firstName: "Fran", lastName: "Former", phone: "7325550180" } },
  },
  select: { id: true, status: true },
});
if (former.status !== "INACTIVE") {
  const superAdminId = accountId("superadmin@sios.test");
  await deactivateAccount(
    { id: superAdminId, type: "STAFF", email: "superadmin@sios.test", firstName: "Sky", lastName: "Superadmin", role: "SUPER_ADMIN", mustChangePassword: false },
    former.id,
  );
}
console.log(`Seeded ${parents.length + 1} parent accounts with contacts`);

// Students

type StudentSeed = {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string | null;
  school: string | null;
  grade: string;
  program: string;
  site: string;
  enrollmentDate: string;
  status: StudentStatus;
  archived: boolean;
  emergencyContact: { name: string; phone: string; relationship: string } | null;
  medicalNotes: string | null;
  parents: string[];
  // Share of classes attended; under 0.75 shows as low attendance.
  attendance: number;
};

const student = (
  firstName: string,
  lastName: string,
  dateOfBirth: string,
  grade: string,
  program: string,
  site: string,
  parentEmails: string[],
  extra: Partial<StudentSeed> = {},
): StudentSeed => ({
  firstName,
  lastName,
  dateOfBirth,
  gender: null,
  school: null,
  grade,
  program,
  site,
  enrollmentDate: "2026-09-08",
  status: "ACTIVE",
  archived: false,
  emergencyContact: null,
  medicalNotes: null,
  parents: parentEmails,
  attendance: 0.92,
  ...extra,
});

const students: StudentSeed[] = [
  // Little Ninjas
  student("Ava", "Johnson", "2018-06-02", "3rd", "Little Ninjas", "Impact", ["parent@sios.test"], {
    gender: "Female",
    school: "Lincoln Elementary",
  }),
  student("Mia", "Smith", "2019-02-14", "2nd", "Little Ninjas", "Impact", ["maria.smith@sios.test", "david.smith@sios.test"], {
    gender: "Female",
    emergencyContact: { name: "Helen Ortiz", phone: "9045550199", relationship: "Aunt" },
  }),
  student("Lucas", "Garcia", "2020-09-30", "1st", "Little Ninjas", "Zarephath", ["lucia.garcia@sios.test"], {
    gender: "Male",
  }),
  student("Zoe", "Nguyen", "2019-11-05", "2nd", "Little Ninjas", "Zarephath", ["kim.nguyen@sios.test"], {
    gender: "Female",
    attendance: 0.97,
  }),
  student("Eli", "Williams", "2020-04-21", "K", "Little Ninjas", "Impact", ["tasha.williams@sios.test"], {
    gender: "Male",
    medicalNotes: "Asthma. Inhaler is in the front pocket of his backpack.",
  }),

  // Youth MMA
  student("Jordan", "Smith", "2014-03-12", "6th", "Youth MMA", "Impact", ["parent@sios.test", "maria.smith@sios.test"], {
    gender: "Male",
    school: "Springfield Middle School",
    enrollmentDate: "2026-08-15",
    emergencyContact: { name: "Helen Ortiz", phone: "9045550199", relationship: "Aunt" },
  }),
  student("Liam", "Brown", "2012-11-23", "8th", "Youth MMA", "Zarephath", ["dana.brown@sios.test"], {
    gender: "Male",
    enrollmentDate: "2026-07-20",
    attendance: 0.5,
  }),
  student("Noah", "Wilson", "2014-01-09", "6th", "Youth MMA", "Impact", ["erin.wilson@sios.test"], {
    gender: "Male",
    enrollmentDate: "2026-08-15",
    attendance: 0.6,
  }),
  student("Ethan", "Moore", "2013-08-30", "7th", "Youth MMA", "Impact", ["chris.moore@sios.test"], {
    gender: "Male",
    enrollmentDate: "2026-08-15",
  }),
  student("Sofia", "Garcia", "2014-04-17", "6th", "Youth MMA", "Impact", ["lucia.garcia@sios.test"], {
    gender: "Female",
    enrollmentDate: "2026-08-15",
    school: "Piscataway Middle School",
  }),
  student("Aiden", "Nguyen", "2012-07-19", "8th", "Youth MMA", "Zarephath", ["kim.nguyen@sios.test"], {
    gender: "Male",
  }),
  student("Harper", "Williams", "2013-12-02", "7th", "Youth MMA", "Zarephath", ["tasha.williams@sios.test"], {
    gender: "Female",
    medicalNotes: "Severe peanut allergy. EpiPen is with the site lead.",
    emergencyContact: { name: "Denise Williams", phone: "7325550151", relationship: "Grandma" },
  }),
  // Not linked to anyone yet, to try Link Student.
  student("Mason", "Lee", "2014-05-27", "6th", "Youth MMA", "Impact", [], { gender: "Male" }),
  student("Chloe", "Patel", "2013-03-08", "7th", "Youth MMA", "Zarephath", [], {
    gender: "Female",
    attendance: 0.62,
  }),

  // Teen Mentoring
  student("Isaiah", "Haddad", "2010-10-11", "10th", "Teen Mentoring", "Impact", ["omar.haddad@sios.test"], {
    gender: "Male",
    school: "Franklin High School",
  }),
  student("Layla", "Haddad", "2011-06-23", "9th", "Teen Mentoring", "Impact", ["omar.haddad@sios.test"], {
    gender: "Female",
    school: "Franklin High School",
  }),
  student("Marcus", "Brown", "2009-01-30", "11th", "Teen Mentoring", "Zarephath", ["dana.brown@sios.test"], {
    gender: "Male",
  }),
  student("Grace", "Kim", "2010-08-14", "10th", "Teen Mentoring", "Zarephath", [], {
    gender: "Prefer not to say",
  }),
  student("Tyler", "Moore", "2011-02-03", "9th", "Teen Mentoring", "Impact", ["chris.moore@sios.test"], {
    gender: "Male",
    status: "INACTIVE",
  }),

  // Archived: hidden everywhere.
  student("Riley", "Evans", "2015-09-09", "5th", "Youth MMA", "Impact", [], { archived: true }),
];

const studentIds = new Map<StudentSeed, number>();
for (const seed of students) {
  const data = {
    firstName: seed.firstName,
    lastName: seed.lastName,
    dateOfBirth: date(seed.dateOfBirth),
    gender: seed.gender,
    school: seed.school,
    grade: seed.grade,
    program: seed.program,
    site: seed.site,
    enrollmentDate: date(seed.enrollmentDate),
    status: seed.status,
    emergencyContactName: seed.emergencyContact?.name ?? null,
    emergencyContactPhone: seed.emergencyContact?.phone ?? null,
    emergencyContactRelationship: seed.emergencyContact?.relationship ?? null,
    medicalNotes: seed.medicalNotes,
    archivedAt: seed.archived ? daysAgo(20) : null,
  };
  const links = { create: seed.parents.map((email) => ({ parentAccountId: accountId(email) })) };

  const existing = await prisma.student.findFirst({
    where: { firstName: data.firstName, lastName: data.lastName, dateOfBirth: data.dateOfBirth },
    select: { id: true },
  });
  const saved = existing
    ? await prisma.student.update({
        where: { id: existing.id },
        data: { ...data, parents: { deleteMany: {}, ...links } },
        select: { id: true },
      })
    : await prisma.student.create({ data: { ...data, parents: links }, select: { id: true } });
  studentIds.set(seed, saved.id);
}
console.log(`Seeded ${students.length} students and their parent links`);

// Attendance: Tuesday and Thursday classes over the last 8 weeks. Today is left open for Take Attendance.

const classDays: Date[] = [];
for (let days = 1; days <= 56; days++) {
  const day = daysAgo(days);
  if (day.getUTCDay() === 2 || day.getUTCDay() === 4) classDays.push(day);
}

const recorderBySite: Record<string, number> = {
  Impact: accountId("staff@sios.test"),
  Zarephath: accountId("coach.rivera@sios.test"),
};
const ABSENCE_NOTES = ["Sick", null, "No ride", "Family event"];

// Absences are spread evenly, so each student's rate holds over any stretch of classes.
// Some classes attended are late, and students with good attendance have some absences excused.
const attending = students.filter((seed) => seed.status === "ACTIVE" && !seed.archived);
const records: { studentId: number; date: Date; status: AttendanceStatus; note: string | null; recordedById: number }[] = [];
for (const [index, seed] of attending.entries()) {
  const studentId = studentIds.get(seed)!;
  let credit = (index * 0.37) % 1;
  let attended = 0;
  let missed = 0;
  for (const day of classDays) {
    if (day < date(seed.enrollmentDate)) continue;
    credit += seed.attendance;
    let status: AttendanceStatus = "PRESENT";
    let note: string | null = null;
    if (credit >= 1) {
      credit -= 1;
      attended++;
      if ((attended + index) % 7 === 0) status = "LATE";
    } else {
      missed++;
      if (seed.attendance >= 0.75 && (missed + index) % 2 === 0) {
        status = "EXCUSED";
        note = "Doctor's appointment";
      } else {
        status = "ABSENT";
        note = ABSENCE_NOTES[(missed + index) % ABSENCE_NOTES.length] ?? null;
      }
    }
    records.push({ studentId, date: day, status, note, recordedById: recorderBySite[seed.site]! });
  }
}
await prisma.attendanceRecord.deleteMany({
  where: { studentId: { in: [...studentIds.values()] }, date: { gte: classDays.at(-1)! } },
});
await prisma.attendanceRecord.createMany({ data: records });
console.log(`Seeded ${records.length} attendance records over ${classDays.length} class days`);

// Form templates. Question types follow the editor's picker: 1 multiple choice, 2 checkbox,
// 3 short text, 4 long text.

type TemplateSeed = {
  title: string;
  description: string;
  questions: { text: string; type: number; answers: string[] }[];
};

const templates: TemplateSeed[] = [
  {
    title: "Program Enrollment Application",
    description: "Apply to enroll a student in a Team Nitro program.",
    questions: [
      { text: "Which program are you applying for?", type: 1, answers: ["Youth MMA", "Little Ninjas", "Teen Mentoring"] },
      { text: "Which site is most convenient for you?", type: 1, answers: ["Impact", "Zarephath"] },
      { text: "What school does your student attend?", type: 3, answers: [] },
      { text: "Why do you want your student to join?", type: 4, answers: [] },
    ],
  },
  {
    title: "Medical Release & Allergies",
    description: "Health information our coaches need to keep your student safe.",
    questions: [
      { text: "Does your student have any of the following?", type: 2, answers: ["Asthma", "Food allergies", "Seizures", "None of the above"] },
      { text: "List any medications and dosages.", type: 4, answers: [] },
      { text: "Do you authorize emergency medical treatment?", type: 1, answers: ["Yes", "No"] },
    ],
  },
  {
    title: "Fall Program Feedback Survey",
    description: "Tell us how the fall season went for your family.",
    questions: [
      { text: "How satisfied are you with the program?", type: 1, answers: ["1", "2", "3", "4", "5"] },
      { text: "How has your student's confidence changed?", type: 1, answers: ["Improved a lot", "Improved a little", "No change"] },
      { text: "Is there anything else you'd like to share?", type: 4, answers: [] },
    ],
  },
  {
    title: "Field Trip Permission Slip",
    description: "Permission for the December trip to the regional tournament.",
    questions: [
      { text: "May your student attend the field trip?", type: 1, answers: ["Yes", "No"] },
      { text: "Emergency phone number during the trip", type: 3, answers: [] },
    ],
  },
];

for (const template of templates) {
  const questions = {
    create: template.questions.map((question) => ({
      questionText: question.text,
      questionType: question.type,
      formTemplateAnswers: { create: question.answers.map((answerText) => ({ answerText })) },
    })),
  };
  const existing = await prisma.formTemplate.findFirst({ where: { title: template.title }, select: { id: true } });
  if (existing) {
    await prisma.formTemplate.update({
      where: { id: existing.id },
      data: { description: template.description, formTemplateQuestions: { deleteMany: {}, ...questions } },
    });
  } else {
    await prisma.formTemplate.create({
      data: { title: template.title, description: template.description, formTemplateQuestions: questions },
    });
  }
}
console.log(`Seeded ${templates.length} form templates`);

// Form responses: every status at least once. Pending ones haven't been filled in yet.

type ResponseSeed = {
  parent: string;
  form: string;
  status: FormResponseStatus;
  assignedDaysAgo: number;
  answers: string[];
};

const responses: ResponseSeed[] = [
  { parent: "parent@sios.test", form: "Fall Program Feedback Survey", status: "UNREAD", assignedDaysAgo: 3, answers: ["4", "Improved a lot", "Ava loves her coaches!"] },
  { parent: "parent@sios.test", form: "Medical Release & Allergies", status: "CONFIRMED", assignedDaysAgo: 60, answers: ["None of the above", "None", "Yes"] },
  { parent: "parent@sios.test", form: "Field Trip Permission Slip", status: "PENDING", assignedDaysAgo: 2, answers: [] },
  { parent: "tasha.williams@sios.test", form: "Medical Release & Allergies", status: "URGENT", assignedDaysAgo: 5, answers: ["Asthma, Food allergies", "Albuterol inhaler as needed (Eli). EpiPen 0.3mg (Harper).", "Yes"] },
  { parent: "maria.smith@sios.test", form: "Fall Program Feedback Survey", status: "READ", assignedDaysAgo: 10, answers: ["5", "Improved a lot", "Thank you for everything this season."] },
  { parent: "dana.brown@sios.test", form: "Fall Program Feedback Survey", status: "REVISIT", assignedDaysAgo: 8, answers: ["2", "No change", "Liam has trouble getting rides on Thursdays. Is there a carpool?"] },
  { parent: "erin.wilson@sios.test", form: "Field Trip Permission Slip", status: "DENIED", assignedDaysAgo: 12, answers: ["No", "7325550110"] },
  { parent: "lucia.garcia@sios.test", form: "Field Trip Permission Slip", status: "CONFIRMED", assignedDaysAgo: 12, answers: ["Yes", "7325550131"] },
  { parent: "kim.nguyen@sios.test", form: "Program Enrollment Application", status: "UNREAD", assignedDaysAgo: 1, answers: ["Little Ninjas", "Zarephath", "Zarephath Elementary", "Zoe's older brother Aiden loves Youth MMA."] },
  { parent: "jamal.carter@sios.test", form: "Program Enrollment Application", status: "PENDING", assignedDaysAgo: 4, answers: [] },
  { parent: "omar.haddad@sios.test", form: "Medical Release & Allergies", status: "READ", assignedDaysAgo: 30, answers: ["None of the above", "None", "Yes"] },
  { parent: "chris.moore@sios.test", form: "Fall Program Feedback Survey", status: "UNREAD", assignedDaysAgo: 6, answers: ["3", "Improved a little", ""] },
];

const parentAccountIds = parents.map((parent) => accountId(parent.email));
await prisma.formResponse.deleteMany({ where: { userID: { in: parentAccountIds } } });
for (const response of responses) {
  const template = templates.find((t) => t.title === response.form)!;
  const parent = parents.find((p) => p.email === response.parent)!;
  await prisma.formResponse.create({
    data: {
      title: template.title,
      status: response.status,
      assignedName: `${parent.firstName} ${parent.lastName}`,
      assignedAt: daysAgo(response.assignedDaysAgo),
      userID: accountId(parent.email),
      formResponseQuestions: {
        create: response.answers.map((answerText, index) => ({
          questionText: template.questions[index]!.text,
          answerText,
        })),
      },
    },
  });
}
console.log(`Seeded ${responses.length} form responses`);

console.log(`
Sign in with any of these (password "password"):
  superadmin@sios.test  Super Admin
  admin@sios.test       Admin
  staff@sios.test       Staff
  new.hire@sios.test    Staff on a temporary password, asked to set a new one
  parent@sios.test      Parent of Ava and Jordan
  pending@sios.test     Pending approval, can't sign in
  inactive@sios.test    Inactive, can't sign in`);

await prisma.$disconnect();
