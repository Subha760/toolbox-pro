import React from "react";
import { StartupExperience } from "./src/startup";
import { createRoot } from "react-dom/client";
const App = React.lazy(() => import("./app.tsx"));
const Admin = React.lazy(() => import("./src/admin.tsx"));
const ownerRoute = /\/admin\/?$/.test(location.pathname);
import "./src/tailwind.css";
import "./styles.css";
import "./src/workbench.css";
import "./src/home-experience.css";
import "./src/tool-polish.css";
import "./src/everyday-workbench.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <StartupExperience />
    <React.Suspense
      fallback={
        <div className="startup-loading" role="status">
          Opening Toolinger…
        </div>
      }
    >
      {ownerRoute ? <Admin /> : <App />}
    </React.Suspense>
  </React.StrictMode>,
);
if (
  "serviceWorker" in navigator &&
  import.meta.env.PROD &&
  location.hostname !== "localhost"
)
  window.addEventListener("load", () =>
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`),
  );
