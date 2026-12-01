export const ROLES = [
  "STANDARD_USER",
  "TECHNICIAN",
  "SUPERVISOR",
  "ASSET_MANAGER",
  "ADMINISTRATOR",
];
export function assert(condition, message) {
  if (!condition) throw Error(message);
}
export function validateParent(records, id, parentId) {
  const visited = new Set([id]);
  let next = parentId;
  while (next) {
    assert(!visited.has(next), "A location cannot be its own ancestor.");
    visited.add(next);
    const record = records.find((r) => r.id === next);
    assert(record, "Parent location no longer exists.");
    next = record.parentId;
  }
}
export function validateUnique(records, input, key) {
  assert(
    !records.some(
      (r) =>
        r.id !== input.id &&
        String(r[key]).trim().toLowerCase() ===
          String(input[key]).trim().toLowerCase(),
    ),
    `${key} must be unique.`,
  );
}
export function timeMinutes(value) {
  if (!/^\d{2}:\d{2}$/.test(value || "")) return NaN;
  const [h, m] = value.split(":").map(Number);
  return h < 24 && m < 60 ? h * 60 + m : NaN;
}
export function bookingInterval(date, time, duration) {
  const start = timeMinutes(time),
    hours = Number(duration),
    startDate = new Date(`${date}T${time}:00`);
  assert(
    Number.isFinite(start) &&
      Number.isInteger(hours) &&
      hours >= 1 &&
      hours <= 4 &&
      start >= 480 &&
      start + hours * 60 <= 1080,
    "Choose 1–4 hours within 08:00–18:00.",
  );
  assert(
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      Number.isFinite(startDate.getTime()) &&
      startDate.getDate() === Number(date.slice(-2)) &&
      startDate.getHours() === Math.floor(start / 60) &&
      startDate.getMinutes() === start % 60,
    "Invalid date or daylight-saving time.",
  );
  assert(
    startDate.getTime() > Date.now(),
    "Choose a future date and start time.",
  );
  return {
    startsAt: startDate.toISOString(),
    endsAt: new Date(startDate.getTime() + hours * 3600000).toISOString(),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}
export function mayCancel(booking, role, userId, now = Date.now()) {
  return (
    new Date(`${booking.date}T${booking.startTime}:00`).getTime() > now &&
    ((booking.status === "PENDING" && booking.requestedBy === userId) ||
      (booking.status === "APPROVED" && role === "SUPERVISOR"))
  );
}
