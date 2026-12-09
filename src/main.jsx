import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { Analytics } from "@vercel/analytics/react";
import "./index.css";
import App from "./App.jsx";

const app = (
  <StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
      <Analytics />
    </HelmetProvider>
  </StrictMode>
);

const container = document.getElementById("root");

// Pages pré-rendues au build : on hydrate le HTML existant.
// Pages non pré-rendues (admin) : rendu classique.
if (container.hasChildNodes()) {
  hydrateRoot(container, app);
} else {
  createRoot(container).render(app);
}
