import { portfolioData } from "@/data/portfolio-data";

const STORAGE_KEY = "portfolio-dashboard-local-v1";

const defaultData = {
  profile: {
    id: "",
    name: portfolioData.profile.name,
    title: portfolioData.profile.title.pt,
    titleEn: portfolioData.profile.title.en,
    bio: portfolioData.profile.summary.pt,
    bioEn: portfolioData.profile.summary.en,
    profileImageUrl: "/profile.webp",
    linkedInUrl: "",
    githubUrl: "",
    trailheadUrl: "",
    email: "",
    phone: "",
    whatsappPhone: portfolioData.whatsapp.number,
    yearsExperience: 0,
    location: "",
  },
  skills: portfolioData.skillGroups.flatMap((group) =>
    group.skills.map((skill, index) => ({
      id: `seed-${group.key}-${index}`,
      name: skill.name,
      nameEn: skill.name,
      level: String(skill.level),
      category: group.title.pt,
      profileId: "",
      displayOrder: index,
    }))
  ),
  projects: portfolioData.projects.map((project) => ({
    id: project.id,
    name: project.name,
    nameEn: project.name,
    description: project.description.pt,
    descriptionEn: project.description.en,
    shortDescription: project.description.pt,
    shortDescriptionEn: project.description.en,
    slug: project.id,
    architectureNotes: "",
    techStack: project.tech,
    imageUrl: project.image,
    githubUrl: project.githubUrl,
    projectUrl: project.projectUrl,
    isFeatured: false,
    profileId: "",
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
  const source = input || {};
  const sourceProfile = source.profile || {};
  const sourceSkills = Array.isArray(source.skills) ? source.skills : [];
  const sourceProjects = Array.isArray(source.projects) ? source.projects : [];

  return {
    ...defaultData,
    ...source,
    profile: {
      ...defaultData.profile,
      ...sourceProfile,
      bio: sourceProfile.bio || sourceProfile.summary || defaultData.profile.bio,
      bioEn: sourceProfile.bioEn || sourceProfile.summary || defaultData.profile.bioEn,
      profileImageUrl:
        sourceProfile.profileImageUrl || sourceProfile.imageUrl || defaultData.profile.profileImageUrl,
      yearsExperience: Number(sourceProfile.yearsExperience || defaultData.profile.yearsExperience) || 0,
    },
    skills: sourceSkills.map((skill, index) => ({
      ...defaultData.skills[0],
      ...skill,
      nameEn: skill.nameEn || skill.name_en || skill.name || "",
      level: String(skill.level ?? ""),
      displayOrder: Number(skill.displayOrder ?? index),
    })),
    projects: sourceProjects.map((project) => ({
      ...defaultData.projects[0],
      ...project,
      nameEn: project.nameEn || project.name || "",
      descriptionEn: project.descriptionEn || project.description || "",
      shortDescription: project.shortDescription || project.description || "",
      shortDescriptionEn: project.shortDescriptionEn || project.descriptionEn || project.description || "",
      projectUrl: project.projectUrl || project.liveUrl || "",
      isFeatured: Boolean(project.isFeatured),
      techStack: Array.isArray(project.techStack) ? project.techStack : [],
    })),
    dirty: {
      ...defaultData.dirty,
      ...(source.dirty || {}),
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
