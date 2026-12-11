/* Configuration SEO centrale : métadonnées par page + données structurées
 * (schema.org). Utilisée côté navigateur (PageEffects) et au build
 * (pré-rendu des pages, sitemap, llms.txt). */

export const SITE_URL = "https://mowandmy.fr";
export const SITE_NAME = "Mow & My";
export const SITE_IMAGE = "/og-image.jpg";

export const BUSINESS = {
  name: SITE_NAME,
  telephone: "+33984674099",
  telephoneDisplay: "09 84 67 40 99",
  streetAddress: "Passage du Rocher",
  postalCode: "44210",
  locality: "Pornic",
  region: "Pays de la Loire",
  country: "FR",
  latitude: 47.1157,
  longitude: -2.1017,
  sameAs: [
    "https://www.instagram.com/mowandmy/",
    "https://www.facebook.com/profile.php?id=100082120245661",
  ],
};

export const SEO_BY_PATH = {
  "/": {
    title: "Mow & My à Pornic — Restaurant, Coffee Shop & Coworking",
    description:
      "Mow & My à Pornic : restaurant healthy et fait maison, coffee shop cosy, coworking calme et ateliers créatifs, Passage du Rocher.",
    canonical: "/home",
  },
  "/home": {
    title: "Mow & My à Pornic | Restaurant healthy, coffee shop & coworking",
    description:
      "Restaurant healthy fait maison, brunch, coffee shop cosy, coworking calme et ateliers créatifs à Pornic (44). Produits locaux et de saison.",
    breadcrumb: "Accueil",
  },
  "/restaurant": {
    title: "Restaurant & brunch à Pornic — cuisine maison et locale | Mow & My",
    description:
      "Carte du moment et brunch à Pornic : cuisine maison avec produits locaux et de saison, options végétariennes. Réservation au 09 84 67 40 99.",
    breadcrumb: "Restaurant",
  },
  "/coffee": {
    title: "Coffee shop cosy à Pornic — boissons & pâtisseries maison | Mow & My",
    description:
      "Le coffee shop de Mow & My à Pornic : cafés, boissons chaudes, pâtisseries maison et jeux de société dans une ambiance cosy.",
    breadcrumb: "Coffee shop",
  },
  "/coworking": {
    title: "Coworking calme à Pornic — WiFi et boisson incluse | Mow & My",
    description:
      "Espace de coworking calme à Pornic : WiFi, boisson chaude incluse, ambiance douce et inspirante pour télétravailleurs et indépendants.",
    breadcrumb: "Coworking",
  },
  "/ateliers": {
    title: "Ateliers créatifs & bien-être à Pornic — agenda | Mow & My",
    description:
      "Agenda des ateliers Mow & My à Pornic : ateliers créatifs, cuisine, bien-être et formations en petit groupe. Dates et réservations.",
    breadcrumb: "Ateliers",
  },
  "/mentions-legales": {
    title: "Mentions légales — Mow & My",
    description: "Mentions légales du site Mow & My à Pornic.",
    noindex: true,
  },
  "/admin": {
    title: "Administration — Mow & My",
    description: "Espace d'administration privé de Mow & My.",
    noindex: true,
  },
};

/** Pages publiques à pré-rendre et à mettre dans le sitemap. */
export const INDEXABLE_PATHS = [
  "/home",
  "/restaurant",
  "/coffee",
  "/coworking",
  "/ateliers",
];

export const NOT_FOUND_SEO = {
  title: "Page introuvable — Mow & My",
  description:
    "La page demandée n'existe pas. Retournez sur le site Mow & My à Pornic.",
  noindex: true,
};

export function getSeoData(pathname) {
  if (pathname.startsWith("/admin")) return SEO_BY_PATH["/admin"];
  return SEO_BY_PATH[pathname] || NOT_FOUND_SEO;
}

export function absoluteUrl(path) {
  return new URL(path, SITE_URL).toString();
}

export function getCanonicalUrl(pathname) {
  const seo = getSeoData(pathname);
  return absoluteUrl(seo.canonical || pathname);
}

/* ---------- Données structurées ---------- */

const DAYS = {
  lundi: "Monday",
  mardi: "Tuesday",
  mercredi: "Wednesday",
  jeudi: "Thursday",
  vendredi: "Friday",
  samedi: "Saturday",
  dimanche: "Sunday",
};

function toTime(h, m) {
  return `${String(h).padStart(2, "0")}:${m || "00"}`;
}

/** "9h - 18h", "09:00-18:30", "9h30 à 19h" → { opens, closes } */
export function parseHours(text) {
  const match = String(text || "").match(
    /(\d{1,2})\s*(?:[h:]\s*(\d{2})?)?\s*(?:-|–|à|a)\s*(\d{1,2})\s*(?:[h:]\s*(\d{2})?)?/i,
  );
  if (!match) return null;
  return { opens: toTime(match[1], match[2]), closes: toTime(match[3], match[4]) };
}

export function buildOpeningHours(hours = {}) {
  const specs = [];
  for (const [day, value] of Object.entries(hours)) {
    const dayOfWeek = DAYS[day.trim().toLowerCase()];
    const parsed = parseHours(value);
    if (dayOfWeek && parsed) {
      specs.push({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: `https://schema.org/${dayOfWeek}`,
        ...parsed,
      });
    }
  }
  return specs;
}

function parsePrice(price) {
  const match = String(price || "").replace(",", ".").match(/\d+(\.\d+)?/);
  return match ? Number(match[0]).toFixed(2) : null;
}

function menuItems(items = []) {
  return items
    .filter((item) => item?.name)
    .map((item) => {
      const price = parsePrice(item.price);
      return {
        "@type": "MenuItem",
        name: item.name.trim(),
        ...(item.desc ? { description: item.desc.trim() } : {}),
        ...(price
          ? { offers: { "@type": "Offer", price, priceCurrency: "EUR" } }
          : {}),
      };
    });
}

function buildMenu(content) {
  const sections = [];
  const carte = menuItems(content.restaurantMenu);
  const brunch = menuItems(content.restaurantBrunch);
  if (carte.length)
    sections.push({ "@type": "MenuSection", name: "Carte du moment", hasMenuItem: carte });
  if (brunch.length)
    sections.push({ "@type": "MenuSection", name: "Brunch", hasMenuItem: brunch });
  if (!sections.length) return null;
  return {
    "@type": "Menu",
    "@id": `${SITE_URL}/restaurant#menu`,
    name: "Carte Mow & My",
    url: absoluteUrl("/restaurant"),
    inLanguage: "fr",
    hasMenuSection: sections,
  };
}

const BUSINESS_ID = `${SITE_URL}/#business`;

function postalAddress() {
  return {
    "@type": "PostalAddress",
    streetAddress: BUSINESS.streetAddress,
    postalCode: BUSINESS.postalCode,
    addressLocality: BUSINESS.locality,
    addressRegion: BUSINESS.region,
    addressCountry: BUSINESS.country,
  };
}

function buildBusiness(content) {
  const openingHours = buildOpeningHours(content.openingHours);
  const menu = buildMenu(content);
  return {
    "@type": ["Restaurant", "CafeOrCoffeeShop"],
    "@id": BUSINESS_ID,
    name: SITE_NAME,
    description:
      "Restaurant healthy et fait maison, brunch, coffee shop cosy, espace de coworking et ateliers créatifs à Pornic.",
    url: absoluteUrl("/home"),
    logo: absoluteUrl("/logo.jpg"),
    image: [
      absoluteUrl(SITE_IMAGE),
      absoluteUrl("/restaurant.jpg"),
      absoluteUrl("/coffee-shop.jpeg"),
      absoluteUrl("/coworking.jpg"),
    ],
    telephone: BUSINESS.telephone,
    address: postalAddress(),
    geo: {
      "@type": "GeoCoordinates",
      latitude: BUSINESS.latitude,
      longitude: BUSINESS.longitude,
    },
    hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `Mow and My, ${BUSINESS.streetAddress}, ${BUSINESS.postalCode} ${BUSINESS.locality}`,
    )}`,
    areaServed: ["Pornic", "Pays de Retz", "Loire-Atlantique"],
    priceRange: "€€",
    currenciesAccepted: "EUR",
    servesCuisine: ["Fait maison", "Healthy", "Brunch", "Produits locaux"],
    acceptsReservations: `tel:${BUSINESS.telephone}`,
    amenityFeature: [
      { "@type": "LocationFeatureSpecification", name: "WiFi", value: true },
      { "@type": "LocationFeatureSpecification", name: "Espace de coworking", value: true },
      { "@type": "LocationFeatureSpecification", name: "Jeux de société", value: true },
    ],
    ...(openingHours.length ? { openingHoursSpecification: openingHours } : {}),
    ...(menu ? { hasMenu: menu } : {}),
    sameAs: BUSINESS.sameAs,
  };
}

function buildEvents(workshops = [], today) {
  return workshops
    .filter((w) => w?.title && w?.date && w.date >= today)
    .map((w) => ({
      "@type": "Event",
      name: w.title.trim(),
      ...(w.description ? { description: w.description.trim() } : {}),
      startDate: w.date,
      // Les ateliers se déroulent sur une journée
      endDate: w.date,
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: {
        "@type": "Place",
        name: SITE_NAME,
        address: postalAddress(),
      },
      image: [absoluteUrl("/ateliers.jpg")],
      organizer: { "@id": BUSINESS_ID },
      performer: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
      // Réservation sur la page Ateliers (le prix n'est pas saisi dans l'admin)
      offers: {
        "@type": "Offer",
        url: absoluteUrl("/ateliers"),
        availability: "https://schema.org/InStock",
        priceCurrency: "EUR",
      },
      url: absoluteUrl("/ateliers"),
    }));
}

function buildBreadcrumb(pathname) {
  const seo = SEO_BY_PATH[pathname];
  if (!seo?.breadcrumb || pathname === "/home") return null;
  return {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: absoluteUrl("/home") },
      { "@type": "ListItem", position: 2, name: seo.breadcrumb, item: absoluteUrl(pathname) },
    ],
  };
}

/** Graphe JSON-LD complet d'une page. `content` = contenu Supabase. */
export function buildJsonLd(pathname, content = {}, today = new Date().toISOString().slice(0, 10)) {
  const seo = getSeoData(pathname);
  if (seo.noindex) return null;

  const graph = [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      inLanguage: "fr-FR",
      publisher: { "@id": BUSINESS_ID },
    },
    buildBusiness(content),
    {
      "@type": "WebPage",
      "@id": `${getCanonicalUrl(pathname)}#webpage`,
      url: getCanonicalUrl(pathname),
      name: seo.title,
      description: seo.description,
      inLanguage: "fr-FR",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": BUSINESS_ID },
    },
  ];

  const breadcrumb = buildBreadcrumb(pathname);
  if (breadcrumb) graph.push(breadcrumb);

  if (pathname === "/ateliers" || pathname === "/home") {
    graph.push(...buildEvents(content.workshops, today));
  }

  return { "@context": "https://schema.org", "@graph": graph };
}
