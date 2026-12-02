import { lazy, Suspense } from "react";
import { Navigate, Routes, Route } from "react-router";
import { isDemo } from "./config.js";
import { useWorkspace } from "../demo/WorkspaceState.js";
import { Unavailable, Loading, StatusPage } from "../components/States.jsx";
import { LiveDashboard } from "../pages/LivePages.jsx";
import { LiveAssetForm, LiveAssetDetails, LiveAssetEditForm } from "../pages/LiveAssetWorkflow.jsx";
const load = (path, name = "default") =>
  lazy(() => path().then((module) => ({ default: module[name] })));
const Dashboard = load(() => import("../pages/Dashboard.jsx"));
const Assets = load(() => import("../pages/AssetDirectory.jsx"));
const AssetDetails = load(() => import("../pages/AssetDetails.jsx"));
const AssetForm = load(() => import("../pages/AssetForm.jsx"));
const Availability = load(
  () => import("../pages/BookingPages.jsx"),
  "Availability",
);
const MyBookings = load(
  () => import("../pages/BookingPages.jsx"),
  "MyBookings",
);
const BookingDetails = load(
  () => import("../pages/BookingPages.jsx"),
  "BookingDetails",
);
const BookingApprovals = load(
  () => import("../pages/BookingPages.jsx"),
  "BookingApprovals",
);
const Maintenance = load(
  () => import("../pages/MaintenancePages.jsx"),
  "MaintenanceTickets",
);
const MaintenanceDetails = load(
  () => import("../pages/MaintenancePages.jsx"),
  "MaintenanceDetails",
);
const ReportIssue = load(
  () => import("../pages/MaintenancePages.jsx"),
  "ReportIssue",
);
const Technician = load(
  () => import("../pages/MaintenancePages.jsx"),
  "TechnicianWorkspace",
);
const Directory = load(
  () => import("../pages/ManagementPages.jsx"),
  "ManagementDirectory",
);
const RecordForm = load(
  () => import("../pages/ManagementPages.jsx"),
  "RecordForm",
);
const Properties = load(
  () => import("../pages/ManagementPages.jsx"),
  "CustomProperties",
);
const Organization = load(
  () => import("../pages/ManagementPages.jsx"),
  "OrganizationSettings",
);
const Profile = load(() => import("../pages/AccountPages.jsx"), "Profile");
const States = load(() => import("../pages/AccountPages.jsx"), "StateShowcase");
function Feature({ name, children, live, roles }) {
  const { role } = useWorkspace();
  if (roles && !roles.includes(role)) return <StatusPage type="403" />;
  return isDemo ? children : (live ?? <Unavailable feature={name} />);
}
const managers = ["ASSET_MANAGER", "ADMINISTRATOR"];
export default function AppRoutes() {
  return (
    <Suspense
      fallback={
        <main className="uc-main-page">
          <Loading />
        </main>
      }
    >
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route
          path="/dashboard"
          element={isDemo ? <Dashboard /> : <LiveDashboard />}
        />
        <Route path="/assets" element={<Assets />} />
        <Route
          path="/assets/new"
          element={
            <Feature name="Asset registration" roles={managers} live={<LiveAssetForm />}>
              <AssetForm key="new" />
            </Feature>
          }
        />
        <Route
          path="/assets/:id/edit"
          element={
            <Feature name="Asset editing" roles={managers} live={<LiveAssetEditForm />}>
              <AssetForm />
            </Feature>
          }
        />
        <Route
          path="/assets/:id"
          element={
            <Feature name="Asset details" live={<LiveAssetDetails />}>
              <AssetDetails />
            </Feature>
          }
        />
        <Route
          path="/availability"
          element={
            <Feature name="Booking availability">
              <Availability />
            </Feature>
          }
        />
        <Route
          path="/bookings"
          element={
            <Feature name="My bookings">
              <MyBookings />
            </Feature>
          }
        />
        <Route
          path="/bookings/:id"
          element={
            <Feature name="Booking details">
              <BookingDetails />
            </Feature>
          }
        />
        <Route
          path="/approvals"
          element={
            <Feature name="Booking approvals" roles={["SUPERVISOR"]}>
              <BookingApprovals />
            </Feature>
          }
        />
        <Route
          path="/maintenance"
          element={
            <Feature name="Maintenance">
              <Maintenance />
            </Feature>
          }
        />
        <Route
          path="/maintenance/report"
          element={
            <Feature name="Issue reporting">
              <ReportIssue />
            </Feature>
          }
        />
        <Route
          path="/maintenance/:id"
          element={
            <Feature name="Maintenance details">
              <MaintenanceDetails />
            </Feature>
          }
        />
        <Route
          path="/tech"
          element={
            <Feature name="Technician workspace" roles={["TECHNICIAN"]}>
              <Technician />
            </Feature>
          }
        />
        {["locations", "categories", "people"].map((kind) => (
          <Route
            key={kind}
            path={"/" + kind}
            element={
              <Feature name={kind} roles={managers}>
                <Directory key={kind} kind={kind} />
              </Feature>
            }
          />
        ))}
        {["locations", "categories", "people"].flatMap((kind) =>
          ["new", ":id/edit"].map((suffix) => (
            <Route
              key={kind + suffix}
              path={`/${kind}/${suffix}`}
              element={
                <Feature name={kind} roles={["ADMINISTRATOR"]}>
                  <RecordForm key={kind + suffix} kind={kind} />
                </Feature>
              }
            />
          )),
        )}
        <Route
          path="/categories/:id/properties"
          element={
            <Feature name="Custom properties" roles={managers}>
              <Properties />
            </Feature>
          }
        />
        <Route
          path="/organization"
          element={
            <Feature name="Organization settings" roles={managers}>
              <Organization />
            </Feature>
          }
        />
        <Route path="/profile" element={<Profile />} />
        <Route path="/states" element={isDemo ? <States /> : <StatusPage />} />
        <Route path="/403" element={<StatusPage type="403" />} />
        <Route path="/404" element={<StatusPage />} />
        <Route path="*" element={<StatusPage />} />
      </Routes>
    </Suspense>
  );
}
