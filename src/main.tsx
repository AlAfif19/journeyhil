import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";

// A sign-in link that lands anywhere else on the site still finishes signing in on the planner.
if (window.location.pathname !== "/planner" && /[#&](access_token|error_description)=/.test(window.location.hash)) {
  window.location.replace(`/planner${window.location.hash}`);
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
