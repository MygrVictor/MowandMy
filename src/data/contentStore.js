const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, "");
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const SUPABASE_TABLE = import.meta.env.VITE_SUPABASE_TABLE || "site_content";

function hasRemoteStore() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

function getLocalStorageValue(key, fallback) {
  if (typeof window === "undefined") return fallback;

  const raw = window.localStorage.getItem(key);
  if (!raw) return fallback;

  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function setLocalStorageValue(key, value) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

async function fetchRemoteValue(key) {
  if (!hasRemoteStore()) return null;

  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?key=eq.${encodeURIComponent(key)}&select=value&limit=1`,
    {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  if (!response.ok) return null;

  const data = await response.json();
  return Array.isArray(data) && data[0] ? data[0].value : null;
}

export async function loadContent(key, fallback) {
  try {
    const remoteValue = await fetchRemoteValue(key);
    if (remoteValue !== null && remoteValue !== undefined) {
      setLocalStorageValue(key, remoteValue);
      return remoteValue;
    }
  } catch {
    // fallback local
  }

  return getLocalStorageValue(key, fallback);
}

/* Contenu injecté dans les pages pré-rendues (window.__MOW_CONTENT__).
 * Le premier rendu l'utilise tel quel pour correspondre exactement au HTML
 * pré-rendu ; loadContent() récupère ensuite la version à jour. */
function getPreloadedStore() {
  const store = globalThis.__MOW_CONTENT__;
  return store && typeof store === "object" ? store : null;
}

export function loadContentSync(key, fallback) {
  const preloaded = getPreloadedStore();
  if (preloaded) return preloaded[key] ?? fallback;
  return getLocalStorageValue(key, fallback);
}

/* ---------- Authentification admin (Supabase Auth) ---------- */

const SESSION_KEY = "admin-session";
export const SAVE_ERROR_EVENT = "content-save-error";

export function getSession() {
  return getLocalStorageValue(SESSION_KEY, null);
}

function storeSession(data) {
  const session = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + data.expires_in * 1000,
    email: data.user?.email,
  };
  setLocalStorageValue(SESSION_KEY, session);
  return session;
}

async function authRequest(grantType, body) {
  const response = await fetch(
    `${SUPABASE_URL}/auth/v1/token?grant_type=${grantType}`,
    {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  if (!response.ok) return null;
  return storeSession(await response.json());
}

export async function signIn(email, password) {
  if (!hasRemoteStore()) return null;
  return authRequest("password", { email, password });
}

export function signOut() {
  const session = getSession();
  window.localStorage.removeItem(SESSION_KEY);
  if (session && hasRemoteStore()) {
    fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${session.access_token}`,
      },
    }).catch(() => {});
  }
}

async function getAccessToken() {
  const session = getSession();
  if (!session) return null;
  // marge de 60 s avant expiration
  if (session.expires_at - Date.now() > 60_000) return session.access_token;

  const refreshed = await authRequest("refresh_token", {
    refresh_token: session.refresh_token,
  });
  if (!refreshed) {
    window.localStorage.removeItem(SESSION_KEY);
    return null;
  }
  return refreshed.access_token;
}

/* ---------- Écriture (réservée à l'admin connecté) ---------- */

async function saveRemoteValue(key, value) {
  if (!hasRemoteStore()) return true;

  const token = await getAccessToken();
  if (!token) return false;

  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?on_conflict=key`,
    {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify([{ key, value }]),
    },
  );
  return response.ok;
}

export async function saveContent(key, value) {
  setLocalStorageValue(key, value);

  let ok;
  try {
    ok = await saveRemoteValue(key, value);
  } catch {
    ok = false;
  }
  if (!ok) {
    window.dispatchEvent(new CustomEvent(SAVE_ERROR_EVENT, { detail: { key } }));
  }
  return ok;
}
