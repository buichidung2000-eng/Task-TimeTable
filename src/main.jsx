import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import ErrorBoundary from "./assets/ErrorBoundary.jsx";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
