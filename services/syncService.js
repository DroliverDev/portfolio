import { dashboardApi } from "@/services/dashboardApi";
import { clearDirty, getData, saveData } from "@/services/localStorageService";

function commitSectionSync(sectionName) {
  const cleared = clearDirty(sectionName);
  const next = {
    ...cleared,
    lastSyncedAt: new Date().toISOString(),
  };

  return saveData(next);
}

export async function syncProfile() {
  const local = getData();

  if (!local.dirty.profile) {
    return { section: "profile", skipped: true };
  }

  await dashboardApi.saveProfile(local.profile);
  const next = commitSectionSync("profile");
  return { section: "profile", skipped: false, state: next };
}

export async function syncSkills() {
  const local = getData();

  if (!local.dirty.skills) {
    return { section: "skills", skipped: true };
  }

  const remoteSkills = await dashboardApi.getSkills();
  const remoteMap = new Map(remoteSkills.map((item) => [item.id, item]));
  const localMap = new Map(local.skills.map((item) => [item.id, item]));

  for (const localSkill of local.skills) {
    if (remoteMap.has(localSkill.id)) {
      await dashboardApi.updateSkill(localSkill);
    } else {
      await dashboardApi.createSkill(localSkill);
    }
  }

  for (const remoteSkill of remoteSkills) {
    if (!localMap.has(remoteSkill.id)) {
      await dashboardApi.deleteSkill(remoteSkill.id);
    }
  }

  const next = commitSectionSync("skills");
  return { section: "skills", skipped: false, state: next };
}

export async function syncProjects() {
  const local = getData();

  if (!local.dirty.projects) {
    return { section: "projects", skipped: true };
  }

  const remoteProjects = await dashboardApi.getProjects();
  const remoteMap = new Map(remoteProjects.map((item) => [item.id, item]));
  const localMap = new Map(local.projects.map((item) => [item.id, item]));

  for (const localProject of local.projects) {
    if (remoteMap.has(localProject.id)) {
      await dashboardApi.updateProject(localProject);
    } else {
      await dashboardApi.createProject(localProject);
    }
  }

  for (const remoteProject of remoteProjects) {
    if (!localMap.has(remoteProject.id)) {
      await dashboardApi.deleteProject(remoteProject.id);
    }
  }

  const next = commitSectionSync("projects");
  return { section: "projects", skipped: false, state: next };
}

export async function syncAll() {
  const results = [];

  const tasks = [syncProfile, syncSkills, syncProjects];
  for (const task of tasks) {
    const result = await task();
    results.push(result);
  }

  const latest = getData();
  const updatedSections = results.filter((item) => !item.skipped).map((item) => item.section);

  return {
    updatedSections,
    skippedSections: results.filter((item) => item.skipped).map((item) => item.section),
    state: latest,
  };
}
