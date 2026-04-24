const STORAGE_KEY = "portfolio-dashboard-local-v1";

const PROFILE_TEMPLATE = {
  id: "",
  name: "",
  title: "",
  titleEn: "",
  bio: "",
  bioEn: "",
  profileImageUrl: "",
  linkedInUrl: "",
  githubUrl: "",
  trailheadUrl: "",
  email: "",
  phone: "",
  whatsappPhone: "",
  yearsExperience: 0,
  location: "",
};

const SKILL_TEMPLATE = {
  id: "",
  name: "",
  nameEn: "",
  level: "",
  category: "",
  profileId: "",
  displayOrder: 0,
};

const PROJECT_TEMPLATE = {
  id: "",
  name: "",
  nameEn: "",
  description: "",
  descriptionEn: "",
  shortDescription: "",
  shortDescriptionEn: "",
  slug: "",
  architectureNotes: "",
  techStack: [],
  imageUrl: "",
  githubUrl: "",
  projectUrl: "",
  isFeatured: false,
  profileId: "",
};

const defaultData = {
  profile: PROFILE_TEMPLATE,
  skills: [],
  projects: [],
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
  const source = input || {};
  const sourceProfile = source.profile && typeof source.profile === "object" ? source.profile : {};
  const sourceSkills = Array.isArray(source.skills) ? source.skills : [];
  const sourceProjects = Array.isArray(source.projects) ? source.projects : [];

  // Ensure skills items are valid objects before mapping
  const validSkills = sourceSkills.filter((s) => s && typeof s === "object");
  const validProjects = sourceProjects.filter((p) => p && typeof p === "object");

  return {
    ...defaultData,
    ...source,
    profile: {
      ...PROFILE_TEMPLATE,
      ...sourceProfile,
      bio: sourceProfile.bio || sourceProfile.summary || PROFILE_TEMPLATE.bio,
      bioEn: sourceProfile.bioEn || sourceProfile.summary || PROFILE_TEMPLATE.bioEn,
      profileImageUrl: sourceProfile.profileImageUrl || sourceProfile.imageUrl || PROFILE_TEMPLATE.profileImageUrl,
      yearsExperience: Number(sourceProfile.yearsExperience || PROFILE_TEMPLATE.yearsExperience) || 0,
    },
    skills: validSkills.map((skill, index) => ({
      ...SKILL_TEMPLATE,
      ...skill,
      nameEn: skill.nameEn || skill.name_en || skill.name || "",
      level: String(skill.level ?? ""),
      displayOrder: Number(skill.displayOrder ?? index),
    })),
    projects: validProjects.map((project) => ({
      ...PROJECT_TEMPLATE,
      ...project,
      nameEn: project.nameEn || project.name || "",
      descriptionEn: project.descriptionEn || project.description || "",
      shortDescription: project.shortDescription || project.description || "",
      shortDescriptionEn: project.shortDescriptionEn || project.descriptionEn || project.description || "",
      projectUrl: project.projectUrl || project.liveUrl || "",
      isFeatured: Boolean(project.isFeatured),
      techStack: Array.isArray(project.techStack)
        ? project.techStack
        : Array.isArray(project.tech)
          ? project.tech
          : [],
    })),
    dirty: {
      ...defaultData.dirty,
      ...(source.dirty && typeof source.dirty === "object" ? source.dirty : {}),
    },
    lastSyncedAt: source.lastSyncedAt || null,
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
