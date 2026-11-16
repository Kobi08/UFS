export const navigation = [
  { group: "Workspace", label: "Overview", icon: "home", to: "/dashboard" },
  { group: "Workspace", label: "Assets", icon: "box", to: "/assets" },
  { group: "Workspace", label: "My bookings", icon: "cal", to: "/bookings" },
  {
    group: "Workspace",
    label: "Maintenance",
    icon: "wrench",
    to: "/maintenance",
  },
  {
    group: "Workspace",
    label: "Availability",
    icon: "cal",
    to: "/availability",
  },
  {
    group: "Workspace",
    label: "Approvals",
    icon: "check",
    to: "/approvals",
    roles: ["SUPERVISOR"],
  },
  {
    group: "Workspace",
    label: "My repairs",
    icon: "bolt",
    to: "/tech",
    roles: ["TECHNICIAN"],
  },
  ...[
    ["Locations", "home", "locations"],
    ["Categories", "layers", "categories"],
    ["People", "users", "people"],
    ["Organization", "settings", "organization"],
  ].map(([label, icon, path]) => ({
    group: "Manage",
    label,
    icon,
    to: "/" + path,
    roles: ["ASSET_MANAGER", "ADMINISTRATOR"],
  })),
  { group: "Account", label: "My profile", icon: "user", to: "/profile" },
  {
    group: "Account",
    label: "UI states",
    icon: "chart",
    to: "/states",
    demoOnly: true,
  },
];
export const visibleNavigation = (role, demo) =>
  navigation.filter(
    (n) => (!n.roles || n.roles.includes(role)) && (!n.demoOnly || demo),
  );
