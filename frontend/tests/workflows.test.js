import test from "node:test";
import assert from "node:assert/strict";
import {
  validateParent,
  validateUnique,
  timeMinutes,
  bookingInterval,
  mayCancel,
} from "../src/utils/validation.js";
import { visibleNavigation } from "../src/app/navigation.js";
test("location hierarchy rejects cycles and missing ancestors", () => {
  const records = [
    { id: "a", parentId: "" },
    { id: "b", parentId: "a" },
    { id: "c", parentId: "b" },
  ];
  assert.throws(() => validateParent(records, "a", "c"), /ancestor/);
  assert.throws(
    () => validateParent(records, "d", "missing"),
    /no longer exists/,
  );
  assert.doesNotThrow(() => validateParent(records, "d", "c"));
});
test("unique identifiers compare case insensitive trimmed values", () => {
  assert.throws(
    () =>
      validateUnique(
        [{ id: "a", assetCode: "OSC-1" }],
        { id: "b", assetCode: " osc-1 " },
        "assetCode",
      ),
    /unique/,
  );
});
test("clock rejects invalid times and booking interval is absolute", () => {
  assert.ok(Number.isNaN(timeMinutes("08:99")));
  assert.ok(Number.isNaN(timeMinutes("24:00")));
  assert.equal(timeMinutes("08:15"), 495);
  assert.throws(() => bookingInterval("2099-02-31", "10:00", 2), /Invalid/);
  assert.throws(() => bookingInterval("2099-01-01", "17:00", 2), /1–4/);
  assert.throws(() => bookingInterval("2000-01-01", "10:00", 1), /future/);
  const interval = bookingInterval("2099-01-01", "10:15", 2);
  assert.equal(
    new Date(interval.endsAt) - new Date(interval.startsAt),
    7200000,
  );
  assert.ok(interval.timeZone);
});
test("owners cancel pending; supervisors cancel approved; past never cancels", () => {
  const b = {
    date: "2099-01-01",
    startTime: "10:00",
    requestedBy: "self",
    status: "PENDING",
  };
  assert.equal(mayCancel(b, "STANDARD_USER", "self"), true);
  assert.equal(mayCancel(b, "STANDARD_USER", "other"), false);
  b.status = "APPROVED";
  assert.equal(mayCancel(b, "STANDARD_USER", "self"), false);
  assert.equal(mayCancel(b, "SUPERVISOR", "other"), true);
  b.date = "2000-01-01";
  assert.equal(mayCancel(b, "SUPERVISOR", "self"), false);
});
test("live navigation contains no role/state preview and respects permissions", () => {
  const basic = visibleNavigation("STANDARD_USER", false);
  assert.ok(
    !basic.some((n) =>
      ["/approvals", "/tech", "/people", "/states"].includes(n.to),
    ),
  );
  assert.ok(
    visibleNavigation("SUPERVISOR", false).some((n) => n.to === "/approvals"),
  );
  assert.ok(
    !visibleNavigation("ADMINISTRATOR", false).some((n) => n.to === "/states"),
  );
  assert.ok(
    visibleNavigation("ADMINISTRATOR", true).some((n) => n.to === "/states"),
  );
});
