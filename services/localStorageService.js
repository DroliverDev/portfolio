const STORAGE_KEY = "portfolio-dashboard-local-v1";

const defaultData = {
  profile: {
    name: "",
    title: "",
    summary: "",
    imageUrl: "",
  },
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
