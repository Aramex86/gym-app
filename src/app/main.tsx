/* src/app/main.tsx — FSAA app layer (Vite template): providers + router wiring.
   This is the composition root of a plain-React FSAA app. */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource-variable/onest";
import "@fontsource-variable/unbounded";
import { AppRouter } from "@pages/router";
import "@app/globals.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <div className="screen">
        <AppRouter />
      </div>
    </BrowserRouter>
  </StrictMode>,
);
