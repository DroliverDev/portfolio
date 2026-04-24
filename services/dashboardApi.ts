import type { Profile, Project, Skill } from "@/types/dashboard";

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
  getProfile: () => request<Profile>("/api/profile"),
  saveProfile: (payload: Profile) =>
    request<Profile>("/api/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  getSkills: () => request<Skill[]>("/api/skills"),
  createSkill: (payload: Skill) =>
    request<Skill>("/api/skills", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateSkill: (payload: Partial<Skill> & { id: string }) =>
    request<Skill>("/api/skills", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteSkill: (id: string) =>
    request<{ id: string }>("/api/skills", {
      method: "DELETE",
      body: JSON.stringify({ id }),
    }),

  getProjects: () => request<Project[]>("/api/projects"),
  createProject: (payload: Project) =>
    request<Project>("/api/projects", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateProject: (payload: Partial<Project> & { id: string }) =>
    request<Project>("/api/projects", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteProject: (id: string) =>
    request<{ id: string }>("/api/projects", {
      method: "DELETE",
      body: JSON.stringify({ id }),
    }),
};
