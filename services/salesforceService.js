const salesforceApiUrl = process.env.SALESFORCE_API_URL;
const salesforceAuthUrl = process.env.SALESFORCE_AUTH_URL;
const salesforceClientId = process.env.SALESFORCE_CLIENT_ID;
const salesforceClientSecret = process.env.SALESFORCE_CLIENT_SECRET;
const salesforceUsername = process.env.SALESFORCE_USERNAME;
const salesforcePassword = process.env.SALESFORCE_PASSWORD;
const salesforceSecurityToken = process.env.SALESFORCE_SECURITY_TOKEN;

let tokenCache = {
  accessToken: null,
  instanceUrl: null,
  expiresAt: 0,
};

async function authenticate() {
  const now = Date.now();
  if (tokenCache.accessToken && tokenCache.expiresAt > now) {
    return tokenCache;
  }

  if (!salesforceAuthUrl) {
    throw new Error("Missing SALESFORCE_AUTH_URL environment variable");
  }

  const body = new URLSearchParams({
    grant_type: "password",
    client_id: salesforceClientId || "",
    client_secret: salesforceClientSecret || "",
    username: salesforceUsername || "",
    password: `${salesforcePassword || ""}${salesforceSecurityToken || ""}`,
  });

  const response = await fetch(salesforceAuthUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Salesforce auth failed: ${text}`);
  }

  const data = await response.json();
  tokenCache = {
    accessToken: data.access_token,
    instanceUrl: data.instance_url,
    expiresAt: now + 1000 * 60 * 45,
  };

  return tokenCache;
}

async function callApex(path, options = {}) {
  const { accessToken, instanceUrl } = await authenticate();
  const base = salesforceApiUrl || instanceUrl;

  if (!base) {
    throw new Error("Missing SALESFORCE_API_URL environment variable");
  }

  const url = `${base.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;

  const response = await fetch(url, {
    method: options.method || "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Salesforce request failed: ${text}`);
  }

  return response.status === 204 ? null : response.json();
}

export async function getSkills() {
  return callApex(process.env.SALESFORCE_SKILLS_ENDPOINT || "skills", { method: "GET" });
}

export async function createSkill(payload) {
  return callApex(process.env.SALESFORCE_SKILLS_ENDPOINT || "skills", {
    method: "POST",
    body: payload,
  });
}

export async function updateSkill(payload) {
  return callApex(process.env.SALESFORCE_SKILLS_ENDPOINT || "skills", {
    method: "PUT",
    body: payload,
  });
}

export async function deleteSkill(payload) {
  return callApex(process.env.SALESFORCE_SKILLS_ENDPOINT || "skills", {
    method: "DELETE",
    body: payload,
  });
}

export async function getProjects() {
  return callApex(process.env.SALESFORCE_PROJECTS_ENDPOINT || "projects", { method: "GET" });
}

export async function createProject(payload) {
  return callApex(process.env.SALESFORCE_PROJECTS_ENDPOINT || "projects", {
    method: "POST",
    body: payload,
  });
}

export async function updateProject(payload) {
  return callApex(process.env.SALESFORCE_PROJECTS_ENDPOINT || "projects", {
    method: "PUT",
    body: payload,
  });
}

export async function deleteProject(payload) {
  return callApex(process.env.SALESFORCE_PROJECTS_ENDPOINT || "projects", {
    method: "DELETE",
    body: payload,
  });
}

export async function getProfile() {
  return callApex(process.env.SALESFORCE_PROFILE_ENDPOINT || "profile", { method: "GET" });
}

export async function updateProfile(payload) {
  return callApex(process.env.SALESFORCE_PROFILE_ENDPOINT || "profile", {
    method: "PUT",
    body: payload,
  });
}
