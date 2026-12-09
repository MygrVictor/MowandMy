/* eslint-disable react-refresh/only-export-components -- point d'entrée build, pas un module de composants */
/* Point d'entrée du pré-rendu (build uniquement, voir scripts/prerender.mjs). */
import { prerenderToNodeStream } from "react-dom/static";
import { StaticRouter } from "react-router";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.jsx";

export {
  SEO_BY_PATH,
  INDEXABLE_PATHS,
  SITE_URL,
  SITE_IMAGE,
  getSeoData,
  getCanonicalUrl,
  absoluteUrl,
  buildJsonLd,
} from "./seo/seoConfig.js";

function streamToString(stream) {
  return new Promise((resolve, reject) => {
    let html = "";
    stream.setEncoding("utf8");
    stream.on("data", (chunk) => (html += chunk));
    stream.on("end", () => resolve(html));
    stream.on("error", reject);
  });
}

/** Rend une URL en HTML, en attendant les pages chargées en différé. */
export async function render(url) {
  const { prelude } = await prerenderToNodeStream(
    <HelmetProvider>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </HelmetProvider>,
  );
  return streamToString(prelude);
}
