import { useEffect, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  SITE_NAME,
  SITE_IMAGE,
  absoluteUrl,
  getCanonicalUrl,
  getSeoData,
} from "../seo/seoConfig";

const subscribe = () => () => {};

/* false pendant le pré-rendu et l'hydratation, true ensuite :
 * les balises <head> pré-rendues (data-ssr) sont alors remplacées par Helmet. */
function useIsClient() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

export default function PageEffects() {
  const location = useLocation();
  const isClient = useIsClient();
  const seo = getSeoData(location.pathname);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location.pathname]);

  useEffect(() => {
    if (!isClient) return;
    document
      .querySelectorAll("head [data-ssr]")
      .forEach((element) => element.remove());
  }, [isClient]);

  if (!isClient) return null;

  const canonicalUrl = getCanonicalUrl(location.pathname);
  const imageUrl = absoluteUrl(SITE_IMAGE);
  const robots = seo.noindex
    ? "noindex,follow"
    : "index,follow,max-image-preview:large";

  return (
    <Helmet>
      <title>{seo.title}</title>
      <meta name="description" content={seo.description} />
      <meta name="robots" content={robots} />
      <link rel="canonical" href={canonicalUrl} />

      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:type" content="website" />
      <meta property="og:locale" content="fr_FR" />
      <meta property="og:title" content={seo.title} />
      <meta property="og:description" content={seo.description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={imageUrl} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={seo.title} />
      <meta name="twitter:description" content={seo.description} />
      <meta name="twitter:image" content={imageUrl} />
    </Helmet>
  );
}
