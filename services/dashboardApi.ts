import type { Profile, Project, Skill } from "@/types/dashboard";

const DASHBOARD_API_BASE_URL =
  process.env.NEXT_PUBLIC_DASHBOARD_API_BASE_URL ||
  "https://us-central1-ict-digital.cloudfunctions.net";

function buildApiUrl(path: string) {
  return `${DASHBOARD_API_BASE_URL}${path}`;
}

function toObject(input: unknown): Record<string, unknown> {
  if (input && typeof input === "object" && !Array.isArray(input)) {
    return input as Record<string, unknown>;
  }
  return {};
}

function toArray<T>(input: unknown): T[] {
  if (Array.isArray(input)) {
    return input as T[];
  }

  const source = toObject(input);
  const nested = source.data ?? source.items ?? source.records ?? source.result;
  return Array.isArray(nested) ? (nested as T[]) : [];
}

function normalizeProfile(input: unknown): Profile {
  const source = toObject(input);
  const profile = toObject(source.data ?? source.result ?? source.record ?? input);
  return {
    id: String(profile.id ?? ""),
    name: String(profile.name ?? ""),
    title: String(profile.title ?? ""),
    titleEn: String(profile.titleEn ?? profile.title_en ?? ""),
    bio: String(profile.bio ?? profile.summary ?? ""),
    bioEn: String(profile.bioEn ?? profile.summaryEn ?? profile.summary_en ?? ""),
    profileImageUrl: String(profile.profileImageUrl ?? profile.imageUrl ?? ""),
    linkedInUrl: String(profile.linkedInUrl ?? profile.linkedinUrl ?? ""),
    githubUrl: String(profile.githubUrl ?? ""),
    trailheadUrl: String(profile.trailheadUrl ?? ""),
    email: String(profile.email ?? ""),
    phone: String(profile.phone ?? ""),
    whatsappPhone: String(profile.whatsappPhone ?? ""),
    yearsExperience: Number(profile.yearsExperience ?? 0) || 0,
    location: String(profile.location ?? ""),
  };
}

function normalizeSkills(input: unknown): Skill[] {
  return toArray<Record<string, unknown>>(input).map((skill, index) => ({
    id: String(skill.id ?? `skill-${index}`),
    name: String(skill.name ?? ""),
    nameEn: String(skill.nameEn ?? skill.name_en ?? skill.name ?? ""),
    level: String(skill.level ?? ""),
    category: String(skill.category ?? ""),
    profileId: String(skill.profileId ?? ""),
    displayOrder: Number(skill.displayOrder ?? index),
  }));
}

function normalizeProjects(input: unknown): Project[] {
  return toArray<Record<string, unknown>>(input).map((project, index) => ({
    id: String(project.id ?? `project-${index}`),
    name: String(project.name ?? ""),
    nameEn: String(project.nameEn ?? project.name ?? ""),
    description: String(project.description ?? ""),
    descriptionEn: String(project.descriptionEn ?? project.description ?? ""),
    shortDescription: String(project.shortDescription ?? project.description ?? ""),
    shortDescriptionEn: String(project.shortDescriptionEn ?? project.descriptionEn ?? project.description ?? ""),
    slug: String(project.slug ?? project.id ?? `project-${index}`),
    architectureNotes: String(project.architectureNotes ?? ""),
    techStack: Array.isArray(project.techStack)
      ? (project.techStack as string[])
      : Array.isArray(project.tech)
        ? (project.tech as string[])
        : [],
    imageUrl: String(project.imageUrl ?? project.image ?? ""),
    githubUrl: String(project.githubUrl ?? ""),
    projectUrl: String(project.projectUrl ?? project.liveUrl ?? ""),
    isFeatured: Boolean(project.isFeatured),
    profileId: String(project.profileId ?? ""),
  }));
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let errorMessage = "Request failed";
    try {
      const body = await response.json();
      errorMessage = body.error ?? errorMessage;
    } catch {
      errorMessage = `HTTP ${response.status}`;
    }
    throw new Error(`[${response.status}] ${errorMessage}`);
  }

  return (await response.json()) as T;
}

export const dashboardApi = {
  getAuthStatus: () =>
    request<{ authenticated: boolean; instance_url: string | null; updatedAt: unknown }>(
      buildApiUrl("/authStatus")
    ),

  getProfile: async () => normalizeProfile(await request<unknown>(buildApiUrl("/profileApi"))),
  saveProfile: (payload: Profile) =>
    request<Profile>(buildApiUrl("/profileApi"), {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  getSkills: async () => normalizeSkills(await request<unknown>(buildApiUrl("/skillsApi"))),
  createSkill: (payload: Skill) =>
    request<Skill>(buildApiUrl("/skillsApi"), {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateSkill: (payload: Partial<Skill> & { id: string }) =>
    request<Skill>(buildApiUrl("/skillsApi"), {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteSkill: (id: string) =>
    request<{ id: string }>(buildApiUrl("/skillsApi"), {
      method: "DELETE",
      body: JSON.stringify({ id }),
    }),

  getProjects: async () => normalizeProjects(await request<unknown>(buildApiUrl("/projectsApi"))),
  createProject: (payload: Project) =>
    request<Project>(buildApiUrl("/projectsApi"), {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateProject: (payload: Partial<Project> & { id: string }) =>
    request<Project>(buildApiUrl("/projectsApi"), {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteProject: (id: string) =>
    request<{ id: string }>(buildApiUrl("/projectsApi"), {
      method: "DELETE",
      body: JSON.stringify({ id }),
    }),
};
