import { lazy, Suspense } from "react";
import { isDemo } from "../app/config.js";
import { useAuth } from "./AuthContext.js";
import { WorkspaceContext } from "../demo/WorkspaceState.js";
import { Loading } from "../components/States.jsx";
const DemoProvider =
  import.meta.env.VITE_APP_MODE === "demo"
    ? lazy(() => import("../demo/DemoWorkspaceProvider.jsx"))
    : null;
export default function WorkspaceProvider({ children }) {
  const { user } = useAuth();
  if (isDemo)
    return (
      <Suspense fallback={<Loading />}>
        <DemoProvider>{children}</DemoProvider>
      </Suspense>
    );
  return (
    <WorkspaceContext.Provider
      value={{
        role: user?.activeOrganization?.role || "",
        organization: { name: user?.activeOrganization?.name || "" },
        assets: [],
        bookings: [],
        tickets: [],
        notice: "",
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}
