import {
  assert,
  validateUnique,
  validateParent,
  ROLES,
  bookingInterval,
  mayCancel,
} from "../utils/validation.js";
import { useEffect, useState } from "react";
import { demoAssets } from "./sampleData.js";
import {
  WorkspaceContext,
  todayISO,
  timeMinutes,
  intervalsOverlap,
  endTime,
  currentUserId,
  technicianId,
  canApprove,
  canManage,
  canRepair,
  START_HOUR,
  END_HOUR,
} from "./WorkspaceState.js";

const STORAGE_KEY = "unicore-complete-demo-v2";
function freshData() {
  return {
    version: 2,
    role: "ASSET_MANAGER",
    assets: demoAssets.map((a) => ({
      ...a,
      operationalStatus:
        a.id === "demo-scn-008" ? "UNDER_MAINTENANCE" : a.operationalStatus,
      locationId:
        "loc-" +
        [
          "Engineering Building",
          "Electronics Laboratory",
          "Fabrication Workshop",
          "RF Laboratory",
          "Instrument Store",
        ].indexOf(a.location),
      categoryId: "cat-" + a.category,
      properties: {},
    })),
    locations: [
      "Engineering Building",
      "Electronics Laboratory",
      "Fabrication Workshop",
      "RF Laboratory",
      "Instrument Store",
    ].map((name, i) => ({ id: "loc-" + i, name, parentId: i ? "loc-0" : "" })),
    categories: ["measurement", "fabrication", "imaging"].map((name) => ({
      id: "cat-" + name,
      name,
      fields: [],
    })),
    people: [
      {
        id: "demo-self",
        name: "Nimali Perera",
        email: "nimali@example.test",
        role: "ASSET_MANAGER",
        status: "ACTIVE",
      },
      {
        id: "demo-tech",
        name: "Ruwan Fernando",
        email: "ruwan@example.test",
        role: "TECHNICIAN",
        status: "ACTIVE",
      },
      {
        id: "demo-other",
        name: "Kasun Silva",
        email: "kasun@example.test",
        role: "STANDARD_USER",
        status: "ACTIVE",
      },
    ],
    organization: {
      name: "Faculty of Engineering",
      type: "University",
      description: "A connected resource workspace.",
    },
    bookings: [
      {
        id: "DEMO-BK-001",
        assetId: "demo-osc-001",
        date: todayISO(2),
        startTime: "10:00",
        endTime: "12:00",
        purpose: "Scheduled equipment session",
        status: "APPROVED",
        requestedBy: currentUserId,
        note: "",
      },
      {
        id: "DEMO-BK-002",
        assetId: "demo-spc-006",
        date: todayISO(3),
        startTime: "08:00",
        endTime: "10:00",
        purpose: "Project measurements",
        status: "PENDING",
        requestedBy: currentUserId,
        note: "",
      },
      {
        id: "DEMO-BK-003",
        assetId: "demo-cam-004",
        date: todayISO(4),
        startTime: "12:00",
        endTime: "14:00",
        purpose: "Inspection and documentation",
        status: "PENDING",
        requestedBy: "demo-other",
        note: "",
      },
    ],
    tickets: [
      {
        id: "DEMO-TK-001",
        assetId: "demo-prn-002",
        title: "Extrusion stops during a print",
        severity: "MEDIUM",
        description:
          "The print job stops unexpectedly after the first few layers.",
        status: "IN_PROGRESS",
        reporterId: "demo-other",
        assignedTo: technicianId,
        notes: [],
        history: [
          { state: "REPORTED", note: "Issue reported" },
          { state: "ASSIGNED", note: "Assigned to Ruwan Fernando" },
          { state: "IN_PROGRESS", note: "Repair started" },
        ],
      },
      {
        id: "DEMO-TK-002",
        assetId: "demo-mul-003",
        title: "Display flickers intermittently",
        severity: "HIGH",
        description: "The digital multimeter display flickers when measuring.",
        status: "REPORTED",
        reporterId: currentUserId,
        assignedTo: null,
        notes: [],
        history: [{ state: "REPORTED", note: "Issue reported" }],
      },
      {
        id: "DEMO-TK-003",
        assetId: "demo-scn-008",
        title: "Battery performance is reduced",
        severity: "LOW",
        description: "The scanner battery drains much faster than expected.",
        status: "AWAITING_VERIFICATION",
        reporterId: currentUserId,
        assignedTo: technicianId,
        notes: ["Battery pack checked and replaced."],
        history: [
          { state: "REPORTED", note: "Issue reported" },
          { state: "ASSIGNED", note: "Assigned" },
          { state: "IN_PROGRESS", note: "Repair started" },
          {
            state: "AWAITING_VERIFICATION",
            note: "Repair submitted for verification",
          },
        ],
      },
    ],
  };
}
function loadData() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (
        p?.version === 2 &&
        [
          "assets",
          "locations",
          "categories",
          "people",
          "bookings",
          "tickets",
        ].every((k) => Array.isArray(p[k])) &&
        ROLES.includes(p.role) &&
        p.organization
      )
        return p;
    }
  } catch {
    /* corrupt preview storage is ignored */
  }
  return freshData();
}
const makeId = (prefix) =>
  `DEMO-${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
const isFuture = ({ date, startTime }) =>
  new Date(`${date}T${startTime}:00`).getTime() > Date.now();
export default function DemoWorkspaceProvider({ children }) {
  const [data, setData] = useState(loadData);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* preview works without storage */
    }
  }, [data]);
  const update = (fn) => setData((prev) => ({ ...prev, ...fn(prev) }));
  const setRole = (role) => {
    assert(ROLES.includes(role), "Unknown role");
    update(() => ({ role }));
  };
  const resetDemo = () => {
    setData(freshData());
    setNotice("Preview data reset. No server records were changed.");
  };
  const closeNotice = () => setNotice("");
  function createBooking(input) {
    const asset = data.assets.find((a) => a.id === input.assetId);
    const timestamps = bookingInterval(
      input.date,
      input.startTime,
      input.duration,
    );
    const start = timeMinutes(input.startTime);
    const duration = Number(input.duration);
    if (!asset || asset.operationalStatus !== "OPERATIONAL")
      throw Error("Choose an operational resource.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date || "") || !isFuture(input))
      throw Error("Choose a future date and start time.");
    if (
      !Number.isInteger(duration) ||
      duration < 1 ||
      duration > 4 ||
      start < START_HOUR * 60 ||
      start + duration * 60 > END_HOUR * 60
    )
      throw Error("Choose 1–4 hours within 08:00–18:00.");
    if (!input.purpose?.trim() || input.purpose.trim().length < 5)
      throw Error("Enter a purpose with at least 5 characters.");
    const b = {
      ...timestamps,
      id: makeId("BK"),
      assetId: asset.id,
      date: input.date,
      startTime: input.startTime,
      endTime: endTime(input.startTime, duration),
      purpose: input.purpose.trim(),
      status: "PENDING",
      requestedBy: currentUserId,
      note: "",
    };
    if (
      data.bookings.some(
        (x) =>
          x.assetId === b.assetId &&
          x.date === b.date &&
          x.status === "APPROVED" &&
          intervalsOverlap(x, b),
      )
    )
      throw Error(
        "This time conflicts with an approved booking. Choose another time.",
      );
    update((prev) => ({ bookings: [b, ...prev.bookings] }));
    setNotice("Demo booking request created. No API request was sent.");
    return b.id;
  }
  function changeBooking(id, action, note = "") {
    const b = data.bookings.find((x) => x.id === id);
    if (!b) throw Error("Booking not found.");
    if (action === "cancel") {
      if (!mayCancel(b, data.role, currentUserId))
        throw Error(
          "Owners can cancel pending requests; supervisors can cancel approved bookings.",
        );
    } else {
      if (!canApprove(data.role))
        throw Error("Switch to Supervisor preview to review bookings.");
      if (b.status !== "PENDING" || !isFuture(b))
        throw Error("Only upcoming pending bookings can be reviewed.");
      if (
        action === "approve" &&
        data.assets.find((a) => a.id === b.assetId)?.operationalStatus !==
          "OPERATIONAL"
      )
        throw Error("The resource is no longer operational.");
      if (
        action === "approve" &&
        data.bookings.some(
          (x) =>
            x.id !== id &&
            x.assetId === b.assetId &&
            x.date === b.date &&
            x.status === "APPROVED" &&
            intervalsOverlap(x, b),
        )
      )
        throw Error("Another approved booking overlaps this time.");
      if (!["approve", "reject"].includes(action))
        throw Error("Unsupported booking action.");
    }
    const status = {
      cancel: "CANCELLED",
      approve: "APPROVED",
      reject: "REJECTED",
    }[action];
    update((prev) => ({
      bookings: prev.bookings.map((x) =>
        x.id === id ? { ...x, status, note: note.trim() || x.note } : x,
      ),
    }));
    setNotice(`Demo booking ${status.toLowerCase()}. No API request was sent.`);
  }
  function createTicket(input) {
    const asset = data.assets.find((a) => a.id === input.assetId);
    if (!asset) throw Error("Select a resource.");
    if ((input.title || "").trim().length < 5)
      throw Error("Provide a short issue title (5+ characters).");
    if ((input.description || "").trim().length < 10)
      throw Error("Describe the issue in at least 10 characters.");
    if (!["LOW", "MEDIUM", "HIGH", "CRITICAL"].includes(input.severity))
      throw Error("Select a severity.");
    const t = {
      id: makeId("TK"),
      assetId: asset.id,
      title: input.title.trim(),
      description: input.description.trim(),
      severity: input.severity,
      status: "REPORTED",
      reporterId: currentUserId,
      assignedTo: null,
      notes: [],
      history: [{ state: "REPORTED", note: "Issue reported in preview" }],
    };
    update((prev) => ({
      tickets: [t, ...prev.tickets],
      assets: prev.assets.map((a) =>
        a.id === asset.id && a.operationalStatus !== "RETIRED"
          ? { ...a, operationalStatus: "UNDER_MAINTENANCE" }
          : a,
      ),
    }));
    setNotice("Demo maintenance issue reported. No API request was sent.");
    return t.id;
  }
  function changeTicket(id, action, note = "") {
    const t = data.tickets.find((x) => x.id === id);
    if (!t) throw Error("Issue not found.");
    let status = t.status;
    let assignedTo = t.assignedTo;
    if (
      action === "assign" &&
      t.status === "REPORTED" &&
      canManage(data.role)
    ) {
      assignedTo = technicianId;
      status = "ASSIGNED";
    } else if (
      action === "start" &&
      t.status === "ASSIGNED" &&
      canRepair(data.role) &&
      t.assignedTo === technicianId
    )
      status = "IN_PROGRESS";
    else if (
      action === "submit" &&
      t.status === "IN_PROGRESS" &&
      canRepair(data.role) &&
      t.assignedTo === technicianId
    ) {
      if (note.trim().length < 5)
        throw Error("Add at least 5 characters of repair notes.");
      status = "AWAITING_VERIFICATION";
    } else if (
      action === "verify" &&
      t.status === "AWAITING_VERIFICATION" &&
      canApprove(data.role)
    )
      status = "VERIFIED";
    else if (
      action === "return" &&
      t.status === "AWAITING_VERIFICATION" &&
      canApprove(data.role)
    ) {
      if (note.trim().length < 5)
        throw Error("Give a reason for returning this repair.");
      status = "IN_PROGRESS";
    } else
      throw Error(
        "This preview role cannot perform that action at this stage.",
      );
    update((prev) => ({
      assets: prev.assets.map((a) =>
        a.id === t.assetId &&
        status === "VERIFIED" &&
        a.operationalStatus === "UNDER_MAINTENANCE" &&
        !prev.tickets.some(
          (other) =>
            other.id !== id &&
            other.assetId === t.assetId &&
            other.status !== "VERIFIED",
        )
          ? { ...a, operationalStatus: "OPERATIONAL" }
          : a,
      ),
      tickets: prev.tickets.map((x) =>
        x.id === id
          ? {
              ...x,
              status,
              assignedTo,
              notes: note.trim() ? [...x.notes, note.trim()] : x.notes,
              history: [
                ...x.history,
                {
                  state: status,
                  note: note.trim() || action,
                  at: new Date().toISOString(),
                },
              ],
            }
          : x,
      ),
    }));
    setNotice(
      `Demo repair moved to ${status.toLowerCase().replaceAll("_", " ")}. No API request was sent.`,
    );
  }

  function saveAsset(input) {
    assert(canManage(data.role), "Asset manager access required.");
    const item = {
      ...input,
      id: input.id || makeId("AS"),
      name: input.name.trim(),
      assetCode: input.assetCode.trim(),
    };
    assert(
      item.name.length >= 2 && item.assetCode.length >= 2,
      "Provide an asset name and code.",
    );
    validateUnique(data.assets, item, "assetCode");
    const location = data.locations.find((l) => l.id === item.locationId),
      category = data.categories.find((c) => c.id === item.categoryId);
    assert(location && category, "Choose an existing category and location.");
    assert(
      ["OPERATIONAL", "UNDER_MAINTENANCE", "UNAVAILABLE", "RETIRED"].includes(
        item.operationalStatus,
      ),
      "Select a valid status.",
    );
    assert(
      item.operationalStatus !== "OPERATIONAL" ||
        !data.tickets.some(
          (t) => t.assetId === item.id && t.status !== "VERIFIED",
        ),
      "Resolve open maintenance issues before restoring this asset.",
    );
    for (const field of category.fields) {
      const value = item.properties?.[field.key];
      assert(
        !field.required || String(value ?? "").trim(),
        `${field.label} is required.`,
      );
      if (field.type === "number" && value !== "" && value !== undefined)
        assert(
          Number.isFinite(Number(value)),
          `${field.label} must be numeric.`,
        );
    }
    Object.assign(item, { location: location.name, category: category.name });
    update((prev) => ({
      assets: prev.assets.some((a) => a.id === item.id)
        ? prev.assets.map((a) => (a.id === item.id ? item : a))
        : [item, ...prev.assets],
    }));
    setNotice("Asset saved to this demo only.");
    return item.id;
  }
  function saveRecord(kind, input) {
    assert(data.role === "ADMINISTRATOR", "Administrator access required.");
    assert(
      ["locations", "categories", "people"].includes(kind),
      "Unknown record type.",
    );
    const item = {
      ...input,
      id: input.id || makeId(kind.toUpperCase()),
      name: input.name.trim(),
    };
    assert(item.name.length >= 2, "Provide a name with at least 2 characters.");
    if (kind === "locations") {
      validateUnique(data.locations, item, "name");
      validateParent(data.locations, item.id, item.parentId);
    }
    if (kind === "categories") {
      validateUnique(data.categories, item, "name");
      item.fields = item.fields || [];
    }
    if (kind === "people") {
      assert(
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item.email),
        "Enter a valid email.",
      );
      assert(ROLES.includes(item.role), "Choose a valid role.");
      validateUnique(data.people, item, "email");
      assert(
        item.id !== currentUserId ||
          (item.status === "ACTIVE" && item.role === "ADMINISTRATOR"),
        "Do not deactivate or demote your own administrator account.",
      );
      const previous = data.people.find((r) => r.id === item.id);
      assert(
        !(
          previous?.role === "ADMINISTRATOR" &&
          (item.role !== "ADMINISTRATOR" || item.status !== "ACTIVE") &&
          !data.people.some(
            (r) =>
              r.id !== item.id &&
              r.role === "ADMINISTRATOR" &&
              r.status === "ACTIVE",
          )
        ),
        "Keep at least one active administrator.",
      );
    }
    update((prev) => ({
      [kind]: prev[kind].some((r) => r.id === item.id)
        ? prev[kind].map((r) => (r.id === item.id ? item : r))
        : [...prev[kind], item],
      assets: prev.assets.map((a) =>
        kind === "locations" && a.locationId === item.id
          ? { ...a, location: item.name }
          : kind === "categories" && a.categoryId === item.id
            ? { ...a, category: item.name }
            : a,
      ),
    }));
    setNotice("Demo record saved. No API request sent.");
    return item.id;
  }
  function archiveRecord(kind, id) {
    assert(data.role === "ADMINISTRATOR", "Administrator access required.");
    assert(
      ["locations", "categories"].includes(kind),
      "Archive is not available for this record.",
    );
    assert(
      !data.assets.some(
        (a) => a[kind === "locations" ? "locationId" : "categoryId"] === id,
      ),
      "Move assigned assets before archiving.",
    );
    if (kind === "locations")
      assert(
        !data.locations.some((l) => l.parentId === id),
        "Move child locations before archiving.",
      );
    update((prev) => ({ [kind]: prev[kind].filter((r) => r.id !== id) }));
    setNotice("Demo record archived.");
  }
  function addProperty(id, field) {
    assert(data.role === "ADMINISTRATOR", "Administrator access required.");
    const category = data.categories.find((c) => c.id === id);
    assert(category, "Category not found.");
    assert(
      field.label.trim() && /^[a-zA-Z][a-zA-Z0-9_]*$/.test(field.key),
      "Provide a label and a stable alphanumeric key.",
    );
    assert(
      !["__proto__", "prototype", "constructor"].includes(field.key),
      "Reserved key.",
    );
    assert(["text", "number"].includes(field.type), "Unsupported field type.");
    assert(
      !category.fields.some((f) => f.key === field.key),
      "Property key already exists.",
    );
    saveRecord("categories", {
      ...category,
      fields: [...category.fields, field],
    });
  }
  function saveOrganization(input) {
    assert(data.role === "ADMINISTRATOR", "Administrator access required.");
    assert(input.name.trim().length >= 2, "Provide an organization name.");
    update(() => ({ organization: { ...input, name: input.name.trim() } }));
    setNotice("Demo organization saved.");
  }
  const value = {
    ...data,
    notice,
    setRole,
    resetDemo,
    closeNotice,
    createBooking,
    changeBooking,
    createTicket,
    changeTicket,
    saveAsset,
    saveRecord,
    archiveRecord,
    addProperty,
    saveOrganization,
  };
  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}
