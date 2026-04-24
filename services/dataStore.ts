import { promises as fs } from "fs";
import path from "path";
import type { DashboardData, Profile, Project, Skill } from "@/types/dashboard";

const dbPath = path.join(process.cwd(), "data", "dashboard-db.json");

const defaultData: DashboardData = {
  profile: {
    id: "",
    name: "Alex Oliveira",
    title: "Salesforce Developer",
    titleEn: "Salesforce Developer",
    bio: "Building scalable Salesforce and frontend solutions with strong product focus.",
    bioEn: "Building scalable Salesforce and frontend solutions with strong product focus.",
    profileImageUrl: "/profile.webp",
    linkedInUrl: "",
    githubUrl: "",
    trailheadUrl: "",
    email: "",
    phone: "",
    whatsappPhone: "",
    yearsExperience: 0,
    location: "",
  },
  skills: [],
  projects: [],
};

async function ensureDbFile() {
  try {
    await fs.access(dbPath);
  } catch {
    await fs.mkdir(path.dirname(dbPath), { recursive: true });
    await fs.writeFile(dbPath, JSON.stringify(defaultData, null, 2), "utf8");
  }
}

export async function readDb(): Promise<DashboardData> {
  await ensureDbFile();
  const raw = await fs.readFile(dbPath, "utf8");
  return JSON.parse(raw) as DashboardData;
}

export async function writeDb(nextData: DashboardData) {
  await fs.writeFile(dbPath, JSON.stringify(nextData, null, 2), "utf8");
}

export async function getProfile() {
  const db = await readDb();
  return db.profile;
}

export async function saveProfile(profile: Profile) {
  const db = await readDb();
  const nextData: DashboardData = { ...db, profile };
  await writeDb(nextData);
  return profile;
}

export async function updateProfile(patch: Partial<Profile>) {
  const db = await readDb();
  const updated: Profile = { ...db.profile, ...patch };
  await writeDb({ ...db, profile: updated });
  return updated;
}

export async function resetProfile() {
  const db = await readDb();
  await writeDb({ ...db, profile: defaultData.profile });
  return defaultData.profile;
}

export async function listSkills() {
  const db = await readDb();
  return db.skills;
}

export async function createSkill(skill: Skill) {
  const db = await readDb();
  const nextSkills = [skill, ...db.skills];
  await writeDb({ ...db, skills: nextSkills });
  return skill;
}

export async function updateSkill(id: string, patch: Partial<Skill>) {
  const db = await readDb();
  const nextSkills = db.skills.map((skill) =>
    skill.id === id ? ({ ...skill, ...patch } as Skill) : skill
  );
  await writeDb({ ...db, skills: nextSkills });
  return nextSkills.find((skill) => skill.id === id) ?? null;
}

export async function deleteSkill(id: string) {
  const db = await readDb();
  const nextSkills = db.skills.filter((skill) => skill.id !== id);
  await writeDb({ ...db, skills: nextSkills });
  return { id };
}

export async function listProjects() {
  const db = await readDb();
  return db.projects;
}

export async function createProject(project: Project) {
  const db = await readDb();
  const nextProjects = [project, ...db.projects];
  await writeDb({ ...db, projects: nextProjects });
  return project;
}

export async function updateProject(id: string, patch: Partial<Project>) {
  const db = await readDb();
  const nextProjects = db.projects.map((project) =>
    project.id === id ? ({ ...project, ...patch } as Project) : project
  );
  await writeDb({ ...db, projects: nextProjects });
  return nextProjects.find((project) => project.id === id) ?? null;
}

export async function deleteProject(id: string) {
  const db = await readDb();
  const nextProjects = db.projects.filter((project) => project.id !== id);
  await writeDb({ ...db, projects: nextProjects });
  return { id };
}
