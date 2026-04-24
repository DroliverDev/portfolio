import { dashboardApi } from "@/services/dashboardApi";
import { clearDirty, getData, saveData, updateSection } from "@/services/localStorageService";

function commitPull(sectionName) {
  const cleared = clearDirty(sectionName);
  return saveData({ ...cleared, lastSyncedAt: new Date().toISOString() });
}

export async function syncProfile() {
  const remoteProfile = await dashboardApi.getProfile();
  updateSection("profile", remoteProfile);
  const next = commitPull("profile");
  return { section: "profile", state: next };
}

export async function syncSkills() {
  const remoteSkills = await dashboardApi.getSkills();
  updateSection("skills", remoteSkills);
  const next = commitPull("skills");
  return { section: "skills", state: next };
}

export async function syncProjects() {
  const remoteProjects = await dashboardApi.getProjects();
  updateSection("projects", remoteProjects);
  const next = commitPull("projects");
  return { section: "projects", state: next };
}

export async function syncAll() {
  const results = [];

  for (const task of [syncProfile, syncSkills, syncProjects]) {
    const result = await task();
    results.push(result);
  }

  const latest = getData();
  return {
    updatedSections: results.map((r) => r.section),
    state: latest,
  };
}
