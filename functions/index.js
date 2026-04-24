const functions = require("firebase-functions/v1");
const admin = require("firebase-admin");
const crypto = require("crypto");

admin.initializeApp();
const db = admin.firestore();

const TOKEN_DOC_PATH = "auth/salesforce";

function getConfig() {
  const config = {
    clientId: process.env.SALESFORCE_CLIENT_ID,
    clientSecret: process.env.SALESFORCE_CLIENT_SECRET,
    redirectUri: process.env.SALESFORCE_REDIRECT_URI,
    loginUrl: process.env.SALESFORCE_LOGIN_URL || "https://login.salesforce.com",
    frontendRedirect:
      process.env.SALESFORCE_FRONTEND_REDIRECT || "http://localhost:3000/dashboard",
  };

  const required = {
    clientId: "SALESFORCE_CLIENT_ID",
    clientSecret: "SALESFORCE_CLIENT_SECRET",
    redirectUri: "SALESFORCE_REDIRECT_URI",
    loginUrl: "SALESFORCE_LOGIN_URL",
  };
  for (const [key, envName] of Object.entries(required)) {
    if (!config[key]) {
      throw new Error(`Missing environment variable: ${envName}`);
    }
  }

  return config;
}

function createState() {
  return `${Date.now()}-${crypto.randomUUID()}`;
}

function buildSignedOAuthState(clientSecret) {
  const payload = `${Date.now()}:${createState()}`;
  const payloadEncoded = Buffer.from(payload, "utf8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", clientSecret)
    .update(payloadEncoded)
    .digest("base64url");
  return `${payloadEncoded}.${signature}`;
}

function validateSignedOAuthState(state, clientSecret) {
  if (!state || typeof state !== "string") {
    return false;
  }

  const separator = state.lastIndexOf(".");
  if (separator <= 0) {
    return false;
  }

  const payloadEncoded = state.slice(0, separator);
  const signature = state.slice(separator + 1);
  const expectedSignature = crypto
    .createHmac("sha256", clientSecret)
    .update(payloadEncoded)
    .digest("base64url");

  if (signature.length !== expectedSignature.length) {
    return false;
  }

  const validSignature = crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );

  if (!validSignature) {
    return false;
  }

  const payload = Buffer.from(payloadEncoded, "base64url").toString("utf8");
  const [timestampRaw] = payload.split(":");
  const timestamp = Number(timestampRaw);
  if (!Number.isFinite(timestamp)) {
    return false;
  }

  const maxAgeMs = 10 * 60 * 1000;
  return Date.now() - timestamp <= maxAgeMs;
}

function readCookie(req, key) {
  const cookieHeader = req.get("cookie") || "";
  if (!cookieHeader) {
    return undefined;
  }

  for (const pair of cookieHeader.split(";")) {
    const trimmed = pair.trim();
    if (!trimmed) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    const name = trimmed.slice(0, separatorIndex).trim();
    if (name !== key) {
      continue;
    }

    const rawValue = trimmed.slice(separatorIndex + 1);
    try {
      return decodeURIComponent(rawValue);
    } catch {
      return rawValue;
    }
  }

  return undefined;
}

async function saveTokenData(tokenData) {
  const filtered = Object.fromEntries(
    Object.entries(tokenData).filter(([, value]) => value !== undefined && value !== null)
  );

  await db.doc(TOKEN_DOC_PATH).set(
    {
      ...filtered,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
}

async function readTokenData() {
  const snapshot = await db.doc(TOKEN_DOC_PATH).get();
  return snapshot.exists ? snapshot.data() : null;
}

function getDataApiConfig() {
  const baseUrl = process.env.SALESFORCE_URL_BASE;
  const config = {
    baseUrl,
    profileApiPath: process.env.SALESFORCE_PROFILE_API_URL,
    skillsApiPath: process.env.SALESFORCE_SKILLS_API_URL,
    projectsApiPath: process.env.SALESFORCE_PROJECTS_API_URL,
  };

  const required = {
    baseUrl: "SALESFORCE_URL_BASE",
    profileApiPath: "SALESFORCE_PROFILE_API_URL",
    skillsApiPath: "SALESFORCE_SKILLS_API_URL",
    projectsApiPath: "SALESFORCE_PROJECTS_API_URL",
  };

  for (const [key, envName] of Object.entries(required)) {
    if (!config[key]) {
      throw new Error(`Missing environment variable: ${envName}`);
    }
  }

  return config;
}

function composeSalesforceUrl(baseUrl, pathOrUrl) {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }

  const sanitizedBase = baseUrl.replace(/\/+$/, "");
  const sanitizedPath = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${sanitizedBase}${sanitizedPath}`;
}

function mergeUrlWithQuery(baseUrl, req) {
  const url = new URL(baseUrl);
  const query = req.query || {};

  for (const [key, value] of Object.entries(query)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== undefined && item !== null) {
          url.searchParams.append(key, String(item));
        }
      }
      continue;
    }

    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
}

async function parseResponseBody(response) {
  if (response.status === 204) {
    return {};
  }

  const text = await response.text();
  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

async function refreshAccessToken() {
  const { clientId, clientSecret, loginUrl } = getConfig();
  const tokenData = await readTokenData();

  if (!tokenData?.refresh_token) {
    throw new Error("No refresh token stored");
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

  const nextTokenData = {
    access_token: tokenResponse.access_token,
    refresh_token: tokenData.refresh_token,
    instance_url: tokenResponse.instance_url || tokenData.instance_url,
    id_url: tokenResponse.id || tokenData.id_url,
  };

  if (!nextTokenData.access_token || !nextTokenData.instance_url) {
    throw new Error("Failed to refresh token: missing required fields");
  }

  await saveTokenData(nextTokenData);
  return nextTokenData;
}

async function requestSalesforceApi({ url, method, body, retryOnUnauthorized = true }) {
  const tokenData = await readTokenData();
  const accessToken = tokenData?.access_token;

  if (!accessToken) {
    throw new Error("Not authenticated with Salesforce. Run /auth/login first.");
  }

  const hasBody = body !== undefined && body !== null;
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(hasBody ? { "Content-Type": "application/json" } : {}),
    },
    ...(hasBody ? { body: JSON.stringify(body) } : {}),
  });

  if (response.status === 401 && retryOnUnauthorized) {
    await refreshAccessToken();
    return requestSalesforceApi({
      url,
      method,
      body,
      retryOnUnauthorized: false,
    });
  }

  const parsedBody = await parseResponseBody(response);
  if (!response.ok) {
    const details = typeof parsedBody === "object" ? JSON.stringify(parsedBody) : String(parsedBody);
    throw new Error(`Salesforce API request failed (${response.status}): ${details}`);
  }

  return {
    status: response.status,
    body: parsedBody,
  };
}

async function proxySalesforceEndpoint(req, res, targetUrl) {
  if (allowCors(req, res)) {
    return;
  }

  const allowedMethods = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);
  if (!allowedMethods.has(req.method)) {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const url = mergeUrlWithQuery(targetUrl, req);
    const payload = req.method === "GET" ? undefined : await safeJson(req);
    const result = await requestSalesforceApi({
      url,
      method: req.method,
      body: payload,
    });

    return res.status(result.status).json(result.body);
  } catch (error) {
    return jsonError(res, 500, error);
  }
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

async function verifyFirebaseAuth(req, res) {
  const bearerToken = (req.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!bearerToken) {
    res.status(401).json({ error: "Missing Firebase token" });
    return false;
  }

  try {
    await admin.auth().verifyIdToken(bearerToken);
    return true;
  } catch (error) {
    res.status(401).json({ error: "Invalid Firebase token", details: error.message });
    return false;
  }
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

function isExpiredAuthorizationCodeError(error) {
  const message = error?.message || "";
  return (
    message.includes("invalid_grant") &&
    message.toLowerCase().includes("expired authorization code")
  );
}

exports.authLogin = functions.https.onRequest(async (req, res) => {
  try {
    const { clientId, clientSecret, redirectUri, loginUrl } = getConfig();

    const state = buildSignedOAuthState(clientSecret);

    const authorizeUrl = new URL(`${loginUrl}/services/oauth2/authorize`);
    authorizeUrl.searchParams.set("response_type", "code");
    authorizeUrl.searchParams.set("client_id", clientId);
    authorizeUrl.searchParams.set("redirect_uri", redirectUri);
    authorizeUrl.searchParams.set("state", state);
    authorizeUrl.searchParams.set("prompt", "login");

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

    if (!state || typeof state !== "string") {
      return res.status(400).json({ error: "Missing state param" });
    }

    const isValidState = validateSignedOAuthState(state, clientSecret);
    if (!isValidState) {
      return res.status(400).json({ error: "Invalid or expired OAuth state - try logging in again" });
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

    if (!tokenResponse.access_token || !tokenResponse.instance_url) {
      throw new Error(
        `Salesforce token response missing required fields: ${JSON.stringify(tokenResponse)}`
      );
    }

    await saveTokenData({
      access_token: tokenResponse.access_token,
      refresh_token: tokenResponse.refresh_token || null,
      instance_url: tokenResponse.instance_url,
      id_url: tokenResponse.id || null,
    });

    return res.redirect(302, frontendRedirect);
  } catch (error) {
    if (isExpiredAuthorizationCodeError(error)) {
      const { frontendRedirect } = getConfig();
      const redirectUrl = new URL(frontendRedirect);
      redirectUrl.searchParams.set("oauthError", "expired_code");
      return res.redirect(302, redirectUrl.toString());
    }

    return res.status(500).json({ error: error.message || "authCallback failed" });
  }
});

exports.authRefresh = functions.https.onRequest(async (req, res) => {
  try {
    await refreshAccessToken();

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
  const { baseUrl, profileApiPath } = getDataApiConfig();
  const profileApiUrl = composeSalesforceUrl(baseUrl, profileApiPath);
  return proxySalesforceEndpoint(req, res, profileApiUrl);
});

exports.skillsApi = functions.https.onRequest(async (req, res) => {
  const { baseUrl, skillsApiPath } = getDataApiConfig();
  const skillsApiUrl = composeSalesforceUrl(baseUrl, skillsApiPath);
  return proxySalesforceEndpoint(req, res, skillsApiUrl);
});

exports.projectsApi = functions.https.onRequest(async (req, res) => {
  const { baseUrl, projectsApiPath } = getDataApiConfig();
  const projectsApiUrl = composeSalesforceUrl(baseUrl, projectsApiPath);
  return proxySalesforceEndpoint(req, res, projectsApiUrl);
});
