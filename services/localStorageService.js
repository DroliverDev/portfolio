import { portfolioData } from "@/data/portfolio-data";

const STORAGE_KEY = "portfolio-dashboard-local-v1";

const defaultData = {
  profile: {
    name: portfolioData.profile.name,
    title: portfolioData.profile.title.pt,
    summary: portfolioData.profile.summary.pt,
    imageUrl: "/profile.webp",
  },
  skills: portfolioData.skillGroups.flatMap((group) =>
    group.skills.map((skill, index) => ({
      id: `seed-${group.key}-${index}`,
      name: skill.name,
      name_en: skill.name,
      level: skill.level,
      category: group.title.pt,
    }))
  ),
  projects: portfolioData.projects.map((project) => ({
    id: project.id,
    name: project.name,
    description: project.description.pt,
    techStack: project.tech,
    imageUrl: project.image,
    githubUrl: project.githubUrl,
    liveUrl: project.projectUrl,
  })),
  dirty: {
    profile: false,
    skills: false,
    projects: false,
  },
  lastSyncedAt: null,
};

function isBrowser() {
  return typeof window !== "undefined";
}

function normalizeData(input) {
  return {
    ...defaultData,
    ...(input || {}),
    profile: {
      ...defaultData.profile,
      ...(input?.profile || {}),
    },
    skills: Array.isArray(input?.skills) ? input.skills : [],
    projects: Array.isArray(input?.projects) ? input.projects : [],
    dirty: {
      ...defaultData.dirty,
      ...(input?.dirty || {}),
    },
    lastSyncedAt: input?.lastSyncedAt || null,
  };
}

export function getData() {
  if (!isBrowser()) {
    return defaultData;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return defaultData;
    }

    const parsed = JSON.parse(raw);
    return normalizeData(parsed);
  } catch {
    return defaultData;
  }
}

export function saveData(data) {
  const normalized = normalizeData(data);

  if (!isBrowser()) {
    return normalized;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
}

export function updateSection(sectionName, newData) {
  const current = getData();
  const next = {
    ...current,
    [sectionName]: newData,
  };

  return saveData(next);
}

export function markDirty(sectionName) {
  const current = getData();
  const next = {
    ...current,
    dirty: {
      ...current.dirty,
      [sectionName]: true,
    },
  };

  return saveData(next);
}

export function clearDirty(sectionName) {
  const current = getData();
  const next = {
    ...current,
    dirty: {
      ...current.dirty,
      [sectionName]: false,
    },
  };

  return saveData(next);
}
