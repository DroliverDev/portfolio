const functions = require("firebase-functions/v1");
const admin = require("firebase-admin");
const crypto = require("crypto");

admin.initializeApp();
const db = admin.firestore();

const TOKEN_DOC_PATH = "auth/salesforce";
const DASHBOARD_DOC_PATH = "dashboard/content";

const DEFAULT_DASHBOARD_DATA = {
  profile: {
    name: "Alex Oliveira",
    title: "Salesforce Developer",
    summary: "Building scalable Salesforce and frontend solutions with strong product focus.",
    imageUrl: "/profile.webp",
  },
  skills: [],
  projects: [],
};

function getConfig() {
  const sf = functions.config().salesforce || {};

  const config = {
    clientId: sf.client_id,
    clientSecret: sf.client_secret,
    redirectUri: sf.redirect_uri,
    loginUrl: sf.login_url,
    frontendRedirect: sf.frontend_redirect || "http://localhost:3000/dashboard",
  };

  const required = ["clientId", "clientSecret", "redirectUri", "loginUrl"];
  for (const key of required) {
    if (!config[key]) {
      throw new Error(`Missing Firebase config: salesforce.${toSnakeCase(key)}`);
    }
  }

  return config;
}

function toSnakeCase(value) {
  return value.replace(/[A-Z]/g, (char) => `_${char.toLowerCase()}`);
}

function createState() {
  return `${Date.now()}-${crypto.randomUUID()}`;
}

function setStateCookie(res, state) {
  res.cookie("sf_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 10 * 60 * 1000,
    path: "/",
  });
}

function clearStateCookie(res) {
  res.clearCookie("sf_oauth_state", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

async function saveTokenData(tokenData) {
  await db.doc(TOKEN_DOC_PATH).set(
    {
      ...tokenData,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
}

async function readTokenData() {
  const snapshot = await db.doc(TOKEN_DOC_PATH).get();
  return snapshot.exists ? snapshot.data() : null;
}

async function readDashboardData() {
  const snapshot = await db.doc(DASHBOARD_DOC_PATH).get();
  if (!snapshot.exists) {
    return { ...DEFAULT_DASHBOARD_DATA };
  }

  const raw = snapshot.data() || {};
  return {
    profile: {
      ...DEFAULT_DASHBOARD_DATA.profile,
      ...(raw.profile || {}),
    },
    skills: Array.isArray(raw.skills) ? raw.skills : [],
    projects: Array.isArray(raw.projects) ? raw.projects : [],
  };
}

async function writeDashboardData(nextData) {
  await db.doc(DASHBOARD_DOC_PATH).set(
    {
      ...nextData,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
}

function jsonError(res, status, error) {
  return res.status(status).json({
    error: error?.message || String(error) || "Unexpected error",
  });
}

function allowCors(req, res) {
  const origin = req.get("origin") || "*";
  res.set("Access-Control-Allow-Origin", origin);
  res.set("Vary", "Origin");
  res.set("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type,Authorization");
  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return true;
  }
  return false;
}

async function safeJson(req) {
  if (!req.body) {
    return {};
  }
  if (typeof req.body === "object") {
    return req.body;
  }
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return {};
}

async function requestToken(bodyParams, loginUrl) {
  const response = await fetch(`${loginUrl}/services/oauth2/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(bodyParams),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Salesforce token request failed: ${text}`);
  }

  return response.json();
}

exports.authLogin = functions.https.onRequest(async (req, res) => {
  try {
    const { clientId, redirectUri, loginUrl } = getConfig();

    const state = createState();
    setStateCookie(res, state);

    const authorizeUrl = new URL(`${loginUrl}/services/oauth2/authorize`);
    authorizeUrl.searchParams.set("response_type", "code");
    authorizeUrl.searchParams.set("client_id", clientId);
    authorizeUrl.searchParams.set("redirect_uri", redirectUri);
    authorizeUrl.searchParams.set("state", state);

    return res.redirect(302, authorizeUrl.toString());
  } catch (error) {
    return res.status(500).json({ error: error.message || "authLogin failed" });
  }
});

exports.authCallback = functions.https.onRequest(async (req, res) => {
  try {
    const { clientId, clientSecret, redirectUri, loginUrl, frontendRedirect } = getConfig();
    const code = req.query.code;
    const state = req.query.state;

    if (!code || typeof code !== "string") {
      return res.status(400).json({ error: "Missing OAuth code" });
    }

    if (!state || typeof state !== "string" || req.cookies.sf_oauth_state !== state) {
      return res.status(400).json({ error: "Invalid OAuth state" });
    }

    const tokenResponse = await requestToken(
      {
        grant_type: "authorization_code",
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        code,
      },
      loginUrl
    );

    await saveTokenData({
      access_token: tokenResponse.access_token,
      refresh_token: tokenResponse.refresh_token,
      instance_url: tokenResponse.instance_url,
      id_url: tokenResponse.id,
    });

    clearStateCookie(res);
    return res.redirect(302, frontendRedirect);
  } catch (error) {
    return res.status(500).json({ error: error.message || "authCallback failed" });
  }
});

exports.authRefresh = functions.https.onRequest(async (req, res) => {
  try {
    const { clientId, clientSecret, loginUrl } = getConfig();
    const tokenData = await readTokenData();

    if (!tokenData?.refresh_token) {
      return res.status(401).json({ error: "No refresh token stored" });
    }

    const tokenResponse = await requestToken(
      {
        grant_type: "refresh_token",
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: tokenData.refresh_token,
      },
      loginUrl
    );

    await saveTokenData({
      access_token: tokenResponse.access_token,
      refresh_token: tokenData.refresh_token,
      instance_url: tokenResponse.instance_url || tokenData.instance_url,
      id_url: tokenResponse.id || tokenData.id_url,
    });

    return res.status(200).json({ ok: true });
  } catch (error) {
    return res.status(500).json({ error: error.message || "authRefresh failed" });
  }
});

exports.authStatus = functions.https.onRequest(async (_req, res) => {
  try {
    const tokenData = await readTokenData();
    const authenticated = Boolean(tokenData?.access_token && tokenData?.instance_url);

    return res.status(200).json({
      authenticated,
      instance_url: authenticated ? tokenData.instance_url : null,
      updatedAt: tokenData?.updatedAt || null,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message || "authStatus failed" });
  }
});

exports.profileApi = functions.https.onRequest(async (req, res) => {
  if (allowCors(req, res)) {
    return;
  }

  try {
    if (req.method === "GET") {
      const data = await readDashboardData();
      return res.status(200).json(data.profile);
    }

    if (req.method === "POST") {
      const payload = await safeJson(req);
      const data = await readDashboardData();
      const nextData = { ...data, profile: payload };
      await writeDashboardData(nextData);
      return res.status(201).json(payload);
    }

    if (req.method === "PUT") {
      const patch = await safeJson(req);
      const data = await readDashboardData();
      const updated = { ...data.profile, ...patch };
      await writeDashboardData({ ...data, profile: updated });
      return res.status(200).json(updated);
    }

    if (req.method === "DELETE") {
      const data = await readDashboardData();
      await writeDashboardData({ ...data, profile: DEFAULT_DASHBOARD_DATA.profile });
      return res.status(200).json(DEFAULT_DASHBOARD_DATA.profile);
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (error) {
    return jsonError(res, 500, error);
  }
});

exports.skillsApi = functions.https.onRequest(async (req, res) => {
  if (allowCors(req, res)) {
    return;
  }

  try {
    if (req.method === "GET") {
      const data = await readDashboardData();
      return res.status(200).json(data.skills);
    }

    if (req.method === "POST") {
      const payload = await safeJson(req);
      if (!payload.id || !payload.name || !payload.name_en || !payload.category) {
        return res.status(400).json({ error: "Invalid skill payload" });
      }

      const data = await readDashboardData();
      const nextSkills = [payload, ...data.skills];
      await writeDashboardData({ ...data, skills: nextSkills });
      return res.status(201).json(payload);
    }

    if (req.method === "PUT") {
      const payload = await safeJson(req);
      if (!payload.id) {
        return res.status(400).json({ error: "Skill id is required" });
      }

      const data = await readDashboardData();
      const nextSkills = data.skills.map((skill) =>
        skill.id === payload.id ? { ...skill, ...payload } : skill
      );
      await writeDashboardData({ ...data, skills: nextSkills });
      const updated = nextSkills.find((skill) => skill.id === payload.id) || null;
      return res.status(200).json(updated);
    }

    if (req.method === "DELETE") {
      const payload = await safeJson(req);
      if (!payload.id) {
        return res.status(400).json({ error: "Skill id is required" });
      }

      const data = await readDashboardData();
      const nextSkills = data.skills.filter((skill) => skill.id !== payload.id);
      await writeDashboardData({ ...data, skills: nextSkills });
      return res.status(200).json({ id: payload.id });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (error) {
    return jsonError(res, 500, error);
  }
});

exports.projectsApi = functions.https.onRequest(async (req, res) => {
  if (allowCors(req, res)) {
    return;
  }

  try {
    if (req.method === "GET") {
      const data = await readDashboardData();
      return res.status(200).json(data.projects);
    }

    if (req.method === "POST") {
      const payload = await safeJson(req);
      if (!payload.id || !payload.name || !payload.description) {
        return res.status(400).json({ error: "Invalid project payload" });
      }

      const data = await readDashboardData();
      const nextProjects = [payload, ...data.projects];
      await writeDashboardData({ ...data, projects: nextProjects });
      return res.status(201).json(payload);
    }

    if (req.method === "PUT") {
      const payload = await safeJson(req);
      if (!payload.id) {
        return res.status(400).json({ error: "Project id is required" });
      }

      const data = await readDashboardData();
      const nextProjects = data.projects.map((project) =>
        project.id === payload.id ? { ...project, ...payload } : project
      );
      await writeDashboardData({ ...data, projects: nextProjects });
      const updated = nextProjects.find((project) => project.id === payload.id) || null;
      return res.status(200).json(updated);
    }

    if (req.method === "DELETE") {
      const payload = await safeJson(req);
      if (!payload.id) {
        return res.status(400).json({ error: "Project id is required" });
      }

      const data = await readDashboardData();
      const nextProjects = data.projects.filter((project) => project.id !== payload.id);
      await writeDashboardData({ ...data, projects: nextProjects });
      return res.status(200).json({ id: payload.id });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (error) {
    return jsonError(res, 500, error);
  }
});
