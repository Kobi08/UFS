export const labelStatus = (s) =>
  ({
    OPERATIONAL: "Operational",
    UNAVAILABLE: "Unavailable",
    UNDER_MAINTENANCE: "Under maintenance",
    RETIRED: "Retired",
    IN_PROGRESS: "In progress",
    REPORTED: "Reported",
    AWAITING_VERIFICATION: "Awaiting verification",
    ASSIGNED: "Assigned",
    VERIFIED: "Verified",
    PENDING: "Pending",
    APPROVED: "Approved",
    REJECTED: "Rejected",
    CANCELLED: "Cancelled",
  })[s] ?? s;
export const titleCase = (s) =>
  String(s)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
