import { StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router";
import "./index.css";
import "./styles/completion.css";
import Protected from "./app/Protected.jsx";
import Login from "./pages/Login.jsx";
import PremiumShell from "./premium/PremiumShell.jsx";
import AuthProvider from "./contexts/AuthProvider.jsx";
import WorkspaceProvider from "./contexts/WorkspaceProvider.jsx";
import { StatusPage, ErrorBoundary } from "./components/States.jsx";
import PublicAsset from "./app/PublicRoute.jsx";
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <PremiumShell>
        <BrowserRouter>
          <AuthProvider>
            <WorkspaceProvider>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route
                  path="/session-expired"
                  element={<StatusPage type="session" />}
                />
                <Route
                  path="/public/assets/:id"
                  element={
                    <Suspense fallback={<p>Loading public resource…</p>}>
                      <PublicAsset />
                    </Suspense>
                  }
                />
                <Route path="/*" element={<Protected />} />
              </Routes>
            </WorkspaceProvider>
          </AuthProvider>
        </BrowserRouter>
      </PremiumShell>
    </ErrorBoundary>
  </StrictMode>,
);
