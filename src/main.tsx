import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerOfflineServiceWorker } from "./lib/offline-sync";
import App from "./App";
import "./index.css";

registerOfflineServiceWorker();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);