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

export function loadContentSync(key, fallback) {
  return getLocalStorageValue(key, fallback);
}

async function saveRemoteValue(key, value) {
  if (!hasRemoteStore()) return;

  await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?on_conflict=key`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify([{ key, value }]),
  });
}

export async function saveContent(key, value) {
  setLocalStorageValue(key, value);

  try {
    await saveRemoteValue(key, value);
  } catch {
    // keep local fallback if remote is unavailable
  }
}
