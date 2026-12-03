// Creates local test accounts + form responses. Run with: npx prisma db seed
// Test-only credentials — never reuse this password anywhere real.
import prisma from "../src/db.js";
import { hashPassword } from "../src/auth/password.js";
import { normalizeEmail } from "../src/models/account.model.js";
import type { AccountStatus, StaffRole, FormResponseStatus} from "../src/generated/prisma/client.js";

const TEST_PASSWORD = "password";

type Name = { firstName: string; lastName: string };
type Seed = { email: string; status: AccountStatus } & (
  | { type: "STAFF"; profile: Name & { role: StaffRole; site?: string; team?: string } }
  | { type: "PARENT"; profile: Name & { phone?: string; address?: string } }
);

const accounts: Seed[] = [
  {
    email: "staff@sios.test",
    type: "STAFF",
    status: "ACTIVE",
    profile: { firstName: "Sam", lastName: "Staff", role: "STAFF", site: "Example Site", team: "Sierra" },
  },
  {
    email: "admin@sios.test",
    type: "STAFF",
    status: "ACTIVE",
    profile: { firstName: "Alex", lastName: "Admin", role: "ADMIN", site: "Example Site" },
  },
  {
    email: "superadmin@sios.test",
    type: "STAFF",
    status: "ACTIVE",
    profile: { firstName: "Sky", lastName: "Superadmin", role: "SUPER_ADMIN" },
  },
  {
    email: "parent@sios.test",
    type: "PARENT",
    status: "ACTIVE",
    profile: {
      firstName: "Pat",
      lastName: "Parent",
      phone: "5551234567",
      address: "111 Somewhere Blvd, Springfield, IL 62701",
    },
  },
  { email: "pending@sios.test", type: "PARENT", status: "PENDING", profile: { firstName: "Penny", lastName: "Pending" } },
  { email: "inactive@sios.test", type: "PARENT", status: "INACTIVE", profile: { firstName: "Ian", lastName: "Inactive" } },
];

const passwordHash = await hashPassword(TEST_PASSWORD);

for (const seed of accounts) {
  const email = normalizeEmail(seed.email);
  const { type, status, profile } = seed;
  const relation =
    seed.type === "PARENT"
      ? { parentProfile: { upsert: { create: seed.profile, update: seed.profile } } }
      : { staffProfile: { upsert: { create: seed.profile, update: seed.profile } } };
  const created =
    seed.type === "PARENT" ? { parentProfile: { create: seed.profile } } : { staffProfile: { create: seed.profile } };

  await prisma.account.upsert({
    where: { email },
    update: { type, status, passwordHash, ...relation },
    create: { email, type, status, passwordHash, ...created },
  });
  console.log(`Seeded ${status.padEnd(8)} ${type.padEnd(6)} ${email} (${profile.firstName} ${profile.lastName})`);
}

// Contacts for the active parent. Replaced on every run.
const parent = await prisma.account.findUniqueOrThrow({ where: { email: "parent@sios.test" } });
await prisma.parentProfile.update({
  where: { accountId: parent.id },
  data: {
    contacts: {
      deleteMany: {},
      create: [
        { firstName: "Jordan", lastName: "Parent", relationship: "Dad", phone: "5552345678", authorizedPickup: true },
        { firstName: "Rose", lastName: "Parent", relationship: "Grandma", phone: "5553456789", authorizedPickup: false },
      ],
    },
  },
});
console.log("Seeded contacts for parent@sios.test");

// Students from the wireframes. Matched by name + date of birth so reruns don't duplicate them.
const students = [
  {
    firstName: "Jordan",
    lastName: "Smith",
    dateOfBirth: new Date("2014-03-12T00:00:00.000Z"),
    grade: "6th",
    program: "Youth MMA",
    site: "Impact",
    school: "Springfield Middle School",
    enrollmentDate: new Date("2026-08-15T00:00:00.000Z"),
    guardianName: "Maria Smith",
    guardianPhone: "9045550142",
    guardianEmail: "maria.smith@example.com",
    linkParent: true,
  },
  {
    firstName: "Ava",
    lastName: "Johnson",
    dateOfBirth: new Date("2018-06-02T00:00:00.000Z"),
    grade: "3rd",
    program: "Little Ninjas",
    site: "Impact",
    enrollmentDate: new Date("2026-09-01T00:00:00.000Z"),
    guardianName: "Pat Parent",
    guardianPhone: "5551234567",
    guardianEmail: "parent@sios.test",
    linkParent: true,
  },
  {
    firstName: "Liam",
    lastName: "Brown",
    dateOfBirth: new Date("2012-11-23T00:00:00.000Z"),
    grade: "8th",
    program: "Youth MMA",
    site: "Zarephath",
    enrollmentDate: new Date("2026-07-20T00:00:00.000Z"),
    guardianName: "Dana Brown",
    guardianPhone: "5559876543",
    guardianEmail: "dana.brown@example.com",
    linkParent: false,
  },
];

for (const { linkParent, ...data } of students) {
  const existing = await prisma.student.findFirst({
    where: { firstName: data.firstName, lastName: data.lastName, dateOfBirth: data.dateOfBirth },
    select: { id: true },
  });
  const student = existing
    ? await prisma.student.update({ where: { id: existing.id }, data })
    : await prisma.student.create({ data });
  if (linkParent) {
    await prisma.studentParentLink.upsert({
      where: { studentId_parentAccountId: { studentId: student.id, parentAccountId: parent.id } },
      update: {},
      create: { studentId: student.id, parentAccountId: parent.id },
    });
  }
  console.log(`Seeded student ${data.firstName} ${data.lastName}${linkParent ? " (linked to parent@sios.test)" : ""}`);
}

// More scholars in Youth MMA at Impact, so that class has a full roster to take attendance for.
const classmates = [
  { firstName: "Noah", lastName: "Wilson", dateOfBirth: "2014-01-09", grade: "6th", guardianName: "Erin Wilson" },
  { firstName: "Ethan", lastName: "Moore", dateOfBirth: "2013-08-30", grade: "7th", guardianName: "Chris Moore" },
  { firstName: "Sofia", lastName: "Garcia", dateOfBirth: "2014-04-17", grade: "6th", guardianName: "Lucia Garcia" },
];
for (const { dateOfBirth, ...rest } of classmates) {
  const data = {
    ...rest,
    dateOfBirth: new Date(`${dateOfBirth}T00:00:00.000Z`),
    program: "Youth MMA",
    site: "Impact",
    enrollmentDate: new Date("2026-08-15T00:00:00.000Z"),
    guardianPhone: "5550001111",
    guardianEmail: `${rest.lastName.toLowerCase()}.family@example.com`,
  };
  const existing = await prisma.student.findFirst({
    where: { firstName: data.firstName, lastName: data.lastName, dateOfBirth: data.dateOfBirth },
    select: { id: true },
  });
  if (existing) await prisma.student.update({ where: { id: existing.id }, data });
  else await prisma.student.create({ data });
  console.log(`Seeded student ${data.firstName} ${data.lastName}`);
}

// Attendance for the last 8 Tuesday/Thursday classes before today, so rates and the
// low-attendance highlight have data. Noah and Liam fall under the 75% threshold.
const P = "PRESENT", A = "ABSENT", L = "LATE", E = "EXCUSED";
const history: { firstName: string; lastName: string; statuses: ("PRESENT" | "ABSENT" | "LATE" | "EXCUSED")[] }[] = [
  { firstName: "Jordan", lastName: "Smith", statuses: [P, P, L, P, P, A, P, P] },
  { firstName: "Ava", lastName: "Johnson", statuses: [P, E, P, P, A, P, P, P] },
  { firstName: "Liam", lastName: "Brown", statuses: [A, P, A, P, A, P, P, A] },
  { firstName: "Noah", lastName: "Wilson", statuses: [P, A, P, A, P, E, A, P] },
  { firstName: "Ethan", lastName: "Moore", statuses: [P, P, P, L, P, P, P, P] },
  { firstName: "Sofia", lastName: "Garcia", statuses: [P, P, P, P, P, P, L, P] },
];
const classDays: Date[] = [];
const day = new Date();
day.setUTCHours(0, 0, 0, 0);
while (classDays.length < 8) {
  day.setUTCDate(day.getUTCDate() - 1);
  if (day.getUTCDay() === 2 || day.getUTCDay() === 4) classDays.push(new Date(day));
}
const staff = await prisma.account.findUniqueOrThrow({ where: { email: "staff@sios.test" } });
// Oldest first, so each pattern reads left to right in time.
const oldestFirst = [...classDays].reverse();
for (const { firstName, lastName, statuses } of history) {
  const student = await prisma.student.findFirst({ where: { firstName, lastName, archivedAt: null } });
  if (!student) continue;
  for (const [i, date] of oldestFirst.entries()) {
    const status = statuses[i];
    if (!status) continue;
    await prisma.attendanceRecord.upsert({
      where: { studentId_date: { studentId: student.id, date } },
      update: { status, recordedById: staff.id },
      create: { studentId: student.id, date, status, recordedById: staff.id },
    });
  }
}
console.log("Seeded attendance for the last 8 classes");
// Dummy Form Responses

console.log("Clearing pre-existing form response info...")
await prisma.formResponseQuestion.deleteMany()
await prisma.formResponse.deleteMany()

console.log("Creating form responses...")
await prisma.formResponse.createMany({
  data: [
    {status: "UNREAD", title: "Dummy Form Res A", userID: 4, assignedName: "Pat Parent"},
    {status: "CONFIRMED", title: "Dummy Form Res B", userID: 4, assignedName: "Pat Parent"},
    {title: "Incomplete Dummy Form Res", userID: 4, assignedName: "Pat Parent"}
  ]
})

console.log("Creating form response questions...")
await prisma.formResponseQuestion.createMany({
  data: [
    {formResponseid: 1, questionText: "Is water wet?", answerText: "Yes"},
    {formResponseid: 1, questionText: "On a scale of 1 to 5, how satisfied are you?", answerText: "4"},
    {formResponseid: 1, questionText: "Is there anything else you'd like to add?", answerText: "Nah I'm good"},
    {formResponseid: 2, questionText: "Is water wet?", answerText: "No"},
    {formResponseid: 2, questionText: "On a scale of 1 to 5, how satisfied are you?", answerText: "2"},
    {formResponseid: 2, questionText: "Is there anything else you'd like to add?", answerText: "Yes, actually."}
  ]
});

await prisma.$disconnect();
