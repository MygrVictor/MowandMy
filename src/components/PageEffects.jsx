import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Helmet } from "react-helmet-async";

const SITE_NAME = "Mow & My";
const SITE_DESCRIPTION =
  "Mow & My à Pornic : restaurant healthy, coffee shop cosy, coworking calme et ateliers créatifs dans un lieu chaleureux, local et convivial.";
const SITE_IMAGE = "/logo.jpg";

const SEO_BY_PATH = {
  "/": {
    title: "Mow & My — Restaurant, Coffee Shop & Coworking à Pornic",
    description:
      "Découvrez Mow & My à Pornic : un lieu doux et chaleureux avec restaurant healthy, coffee shop cosy, coworking calme et ateliers créatifs.",
    noindex: true,
    keywords: [
      "Mow & My",
      "Pornic",
      "restaurant healthy",
      "coffee shop cosy",
      "coworking calme",
    ],
  },
  "/home": {
    title:
      "Mow & My à Pornic | Restaurant healthy, coffee shop cosy & coworking",
    description:
      "Mow & My à Pornic : restaurant healthy avec produits locaux, coffee shop cosy, espace coworking calme et ateliers créatifs dans un lieu doux.",
    keywords: [
      "restaurant healthy Pornic",
      "coffee shop cosy Pornic",
      "coworking calme Pornic",
      "produits locaux",
      "sans gluten",
    ],
  },
  "/restaurant": {
    title:
      "Restaurant healthy à Pornic — produits locaux et options sans gluten",
    description:
      "Découvrez le restaurant Mow & My à Pornic : cuisine maison, produits locaux et de saison, options sans gluten et brunch généreux le dimanche.",
    keywords: [
      "restaurant Pornic",
      "cuisine maison",
      "produits locaux",
      "sans gluten",
      "brunch",
    ],
  },
  "/coffee": {
    title: "Coffee Shop cosy à Pornic — boissons chaudes et pâtisseries maison",
    description:
      "Installez-vous au coffee shop Mow & My à Pornic : boissons chaudes, pâtisseries maison, options sans gluten selon les recettes et ambiance cosy.",
    keywords: [
      "coffee shop Pornic",
      "boissons chaudes",
      "pâtisseries maison",
      "ambiance cosy",
      "sans gluten",
    ],
  },
  "/coworking": {
    title: "Coworking calme à Pornic — espace de travail doux et inspirant",
    description:
      "Travaillez dans un espace de coworking calme à Pornic avec WiFi, boisson chaude incluse, ambiance douce et cadre inspirant.",
    keywords: [
      "coworking Pornic",
      "espace calme",
      "WiFi",
      "travail serein",
      "ambiance douce",
    ],
  },
  "/ateliers": {
    title: "Ateliers créatifs et bien-être à Pornic — Mow & My",
    description:
      "Retrouvez les ateliers Mow & My à Pornic : cuisine, bien-être et moments de partage dans une ambiance conviviale et apaisante.",
    keywords: [
      "ateliers Pornic",
      "bien-être",
      "cuisine",
      "partage",
      "créativité",
    ],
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

function buildAbsoluteUrl(pathname) {
  if (typeof window === "undefined") return pathname;
  return new URL(pathname, window.location.origin).toString();
}

function getSeoData(pathname) {
  if (pathname.startsWith("/admin")) return SEO_BY_PATH["/admin"];
  if (SEO_BY_PATH[pathname]) return SEO_BY_PATH[pathname];
  return {
    title: "Page introuvable — Mow & My",
    description:
      "La page demandée n'existe pas. Retournez sur le site Mow & My à Pornic.",
    noindex: true,
  };
}

export default function PageEffects() {
  const location = useLocation();
  const seo = getSeoData(location.pathname);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location.pathname]);

  const canonicalPath = location.pathname === "/" ? "/home" : location.pathname;
  const canonicalUrl = buildAbsoluteUrl(canonicalPath);
  const imageUrl = buildAbsoluteUrl(SITE_IMAGE);
  const robots = seo.noindex ? "noindex,nofollow" : "index,follow";

  return (
    <Helmet>
      <title>{seo.title}</title>
      <meta name="description" content={seo.description || SITE_DESCRIPTION} />
      <meta
        name="keywords"
        content={(
          seo.keywords || [
            "Mow & My",
            "Pornic",
            "restaurant healthy",
            "coffee shop cosy",
            "coworking calme",
          ]
        ).join(", ")}
      />
      <meta name="robots" content={robots} />
      <link rel="canonical" href={canonicalUrl} />

      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={seo.title} />
      <meta
        property="og:description"
        content={seo.description || SITE_DESCRIPTION}
      />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={imageUrl} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={seo.title} />
      <meta
        name="twitter:description"
        content={seo.description || SITE_DESCRIPTION}
      />
      <meta name="twitter:image" content={imageUrl} />

      {!seo.noindex && (
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "LocalBusiness",
            name: SITE_NAME,
            description: SITE_DESCRIPTION,
            url: canonicalUrl,
            image: imageUrl,
            priceRange: "€€",
            servesCuisine: ["Cuisine maison", "Healthy", "Produits locaux"],
            areaServed: "Pornic",
            telephone: "+33 9 84 67 40 99",
            address: {
              "@type": "PostalAddress",
              streetAddress: "Passage du Rocher",
              addressLocality: "Pornic",
              postalCode: "44210",
              addressCountry: "FR",
            },
            sameAs: [
              "https://www.instagram.com/mowandmy/?hl=fr",
              "https://www.facebook.com/profile.php?id=100082120245661&locale=fr_FR",
            ],
          })}
        </script>
      )}
    </Helmet>
  );
}
