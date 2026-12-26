import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { SettingsWindow } from "./components/SettingsWindow";
import "./index.css";

const params = new URLSearchParams(window.location.search);
const isSettingsView = params.get("view") === "settings";

createRoot(document.getElementById("root")!).render(
  <StrictMode>{isSettingsView ? <SettingsWindow /> : <App />}</StrictMode>
);
