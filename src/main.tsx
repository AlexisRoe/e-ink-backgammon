import "@/styles/ui-lib.css";
import "@/styles/app.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/app/app.component";
import { installTrustedTypesPolicy } from "@/hooks/trusted-types.utils";

installTrustedTypesPolicy();

/** Mount point from index.html. */
const root = document.getElementById("root");

if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
