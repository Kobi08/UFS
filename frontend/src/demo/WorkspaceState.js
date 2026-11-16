import { createContext, useContext } from "react";
export const WorkspaceContext = createContext(null);
export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("Workspace preview provider is missing");
  return value;
}
export const DEMO_ROLES = [
  "STANDARD_USER",
  "TECHNICIAN",
  "SUPERVISOR",
  "ASSET_MANAGER",
  "ADMINISTRATOR",
];
export function todayISO(offset = 0) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function humanDate(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "Not set";
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(y, m - 1, d));
}
export { timeMinutes } from "../utils/validation.js";
import { timeMinutes } from "../utils/validation.js";
export function endTime(start, duration) {
  const mins = timeMinutes(start) + duration * 60;
  return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
}
export function intervalsOverlap(a, b) {
  return (
    timeMinutes(a.startTime) < timeMinutes(b.endTime) &&
    timeMinutes(b.startTime) < timeMinutes(a.endTime)
  );
}
export function resourceFor(assets, id) {
  return assets.find((a) => a.id === id);
}
export const currentUserId = "demo-self";
export const technicianId = "demo-tech";
export const DEMO_USERS = [
  { id: "demo-self", name: "Nimali Perera" },
  { id: "demo-tech", name: "Ruwan Fernando" },
  { id: "demo-other", name: "Kasun Silva" },
];
export const userName = (id) =>
  DEMO_USERS.find((x) => x.id === id)?.name || "Unassigned";
export const canApprove = (role) => role === "SUPERVISOR";
export const canManage = (role) =>
  ["ASSET_MANAGER", "ADMINISTRATOR"].includes(role);
export const canRepair = (role) => role === "TECHNICIAN";
export const validTomorrow = () => todayISO(1);
export const START_HOUR = 8,
  END_HOUR = 18;
