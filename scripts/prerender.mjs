/* Pré-rendu SEO : génère un vrai HTML par page (contenu, balises <head>,
 * JSON-LD), plus sitemap.xml et llms.txt, à partir du build Vite.
 * Lancé par `npm run build`. */
import { readFile, writeFile, rm } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import { loadEnv } from "vite";

// Même fuseau que les visiteurs : les dates (ateliers, calendrier) sont
// calculées comme dans leur navigateur, sans écart à l'hydratation.
process.env.TZ = "Europe/Paris";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const serverDir = path.join(root, "dist-server");

const env = { ...loadEnv("production", root, "VITE_"), ...process.env };
const SUPABASE_URL = env.VITE_SUPABASE_URL?.replace(/\/$/, "");
const SUPABASE_KEY = env.VITE_SUPABASE_ANON_KEY;
const SUPABASE_TABLE = env.VITE_SUPABASE_TABLE || "site_content";

const PUBLIC_KEYS = [
  "openingHours",
  "restaurantMenu",
  "restaurantBrunch",
  "workshops",
  "avis",
];

async function fetchContent() {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    console.warn("[prerender] Supabase non configuré : contenu vide.");
    return {};
  }
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?select=key,value`,
      { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } },
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = await res.json();
    return Object.fromEntries(
      rows.filter((r) => PUBLIC_KEYS.includes(r.key)).map((r) => [r.key, r.value]),
    );
  } catch (error) {
    console.warn(`[prerender] Lecture Supabase impossible (${error.message}) : contenu vide.`);
    return {};
  }
}

const escapeHtml = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

// JSON sûr dans un <script> (empêche de fermer la balise)
const safeJson = (value) =>
  JSON.stringify(value)
    .replaceAll("<", "\\u003c")
    .replaceAll(" ", "\\u2028")
    .replaceAll(" ", "\\u2029");

function headTags(ssr, pathname, content) {
  const seo = ssr.getSeoData(pathname);
  const canonical = ssr.getCanonicalUrl(pathname);
  const image = ssr.absoluteUrl(ssr.SITE_IMAGE);
  const robots = seo.noindex ? "noindex,follow" : "index,follow,max-image-preview:large";
  const t = escapeHtml(seo.title);
  const d = escapeHtml(seo.description);
  const tags = [
    `<title data-ssr>${t}</title>`,
    `<meta data-ssr name="description" content="${d}" />`,
    `<meta data-ssr name="robots" content="${robots}" />`,
    `<link data-ssr rel="canonical" href="${canonical}" />`,
    `<meta data-ssr property="og:site_name" content="Mow &amp; My" />`,
    `<meta data-ssr property="og:type" content="website" />`,
    `<meta data-ssr property="og:locale" content="fr_FR" />`,
    `<meta data-ssr property="og:title" content="${t}" />`,
    `<meta data-ssr property="og:description" content="${d}" />`,
    `<meta data-ssr property="og:url" content="${canonical}" />`,
    `<meta data-ssr property="og:image" content="${image}" />`,
    `<meta data-ssr property="og:image:width" content="1200" />`,
    `<meta data-ssr property="og:image:height" content="630" />`,
    `<meta data-ssr name="twitter:card" content="summary_large_image" />`,
    `<meta data-ssr name="twitter:title" content="${t}" />`,
    `<meta data-ssr name="twitter:description" content="${d}" />`,
    `<meta data-ssr name="twitter:image" content="${image}" />`,
  ];
  const jsonLd = ssr.buildJsonLd(pathname, content);
  if (jsonLd) {
    tags.push(`<script type="application/ld+json">${safeJson(jsonLd)}</script>`);
  }
  return tags.join("\n    ");
}

function buildPage(template, { head, html, content }) {
  const page = template
    .replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, head)
    .replace(
      '<div id="root"></div>',
      `<script>window.__MOW_CONTENT__=${safeJson(content)}</script>\n    <div id="root">${html}</div>`,
    );
  if (page === template) throw new Error("Gabarit index.html inattendu");
  return page;
}

function buildSitemap(ssr, today) {
  const urls = ssr.INDEXABLE_PATHS.map(
    (p) => `  <url>
    <loc>${ssr.absoluteUrl(p)}</loc>
    <lastmod>${today}</lastmod>
  </url>`,
  ).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

function buildLlmsTxt(ssr, content, today) {
  const lines = [
    "# Mow & My",
    "",
    "> Lieu de vie à Pornic (Loire-Atlantique, 44210) qui réunit un restaurant healthy et fait maison, un brunch, un coffee shop cosy, un espace de coworking et des ateliers créatifs.",
    "",
    "- Adresse : Passage du Rocher, 44210 Pornic, France",
    "- Téléphone / réservation : 09 84 67 40 99",
    "- Instagram : https://www.instagram.com/mowandmy/",
    "- Facebook : https://www.facebook.com/profile.php?id=100082120245661",
    "",
  ];

  const hours = content.openingHours || {};
  const order = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
  const hourLines = order.filter((d) => hours[d]).map((d) => `- ${d} : ${hours[d].trim()}`);
  if (hourLines.length) lines.push("## Horaires", "", ...hourLines, "");

  const menuSection = (title, items = []) => {
    const rows = items
      .filter((i) => i?.name)
      .map((i) => `- ${i.name.trim()}${i.price ? ` (${i.price.trim()})` : ""}${i.desc ? ` : ${i.desc.trim()}` : ""}`);
    if (rows.length) lines.push(`## ${title}`, "", ...rows, "");
  };
  menuSection("Carte du moment", content.restaurantMenu);
  menuSection("Brunch", content.restaurantBrunch);

  const events = (content.workshops || [])
    .filter((w) => w?.title && w?.date && w.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((w) => `- ${w.date} : ${w.title.trim()}${w.description ? ` — ${w.description.trim()}` : ""}`);
  if (events.length) lines.push("## Prochains ateliers", "", ...events, "");

  lines.push("## Pages", "");
  for (const p of ssr.INDEXABLE_PATHS) {
    const seo = ssr.SEO_BY_PATH[p];
    lines.push(`- [${seo.breadcrumb || seo.title}](${ssr.absoluteUrl(p)}) : ${seo.description}`);
  }
  lines.push("", `Mis à jour le ${today}.`, "");
  return lines.join("\n");
}

async function main() {
  const ssr = await import(pathToFileURL(path.join(serverDir, "entry-server.js")).href);
  const template = await readFile(path.join(dist, "index.html"), "utf8");
  const content = await fetchContent();
  const today = new Date().toISOString().slice(0, 10);

  // Gabarit brut (non pré-rendu) pour l'admin
  await writeFile(path.join(dist, "app.html"), template);

  // Le pré-rendu lit le contenu via globalThis, comme le navigateur
  globalThis.__MOW_CONTENT__ = content;

  const pages = [
    ["/", "index.html"],
    ...ssr.INDEXABLE_PATHS.map((p) => [p, `${p.slice(1)}.html`]),
    ["/mentions-legales", "mentions-legales.html"],
    ["/404", "404.html"],
  ];

  for (const [url, file] of pages) {
    const html = await ssr.render(url);
    const head = headTags(ssr, url, content);
    await writeFile(path.join(dist, file), buildPage(template, { head, html, content }));
    console.log(`[prerender] ${url} -> dist/${file}`);
  }

  await writeFile(path.join(dist, "sitemap.xml"), buildSitemap(ssr, today));
  await writeFile(path.join(dist, "llms.txt"), buildLlmsTxt(ssr, content, today));
  console.log("[prerender] sitemap.xml, llms.txt");

  await rm(serverDir, { recursive: true, force: true });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
