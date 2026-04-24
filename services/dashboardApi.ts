import type { Profile, Project, Skill } from "@/types/dashboard";

const DASHBOARD_API_BASE_URL =
  process.env.NEXT_PUBLIC_DASHBOARD_API_BASE_URL ||
  "https://us-central1-ict-digital.cloudfunctions.net";

function buildApiUrl(path: string) {
  return `${DASHBOARD_API_BASE_URL}${path}`;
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
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? "Request failed");
  }

  return (await response.json()) as T;
}

export const dashboardApi = {
  getAuthStatus: () =>
    request<{ authenticated: boolean; instance_url: string | null; updatedAt: unknown }>(
      buildApiUrl("/authStatus")
    ),

  getProfile: () => request<Profile>(buildApiUrl("/profileApi")),
  saveProfile: (payload: Profile) =>
    request<Profile>(buildApiUrl("/profileApi"), {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  getSkills: () => request<Skill[]>(buildApiUrl("/skillsApi")),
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

  getProjects: () => request<Project[]>(buildApiUrl("/projectsApi")),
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
