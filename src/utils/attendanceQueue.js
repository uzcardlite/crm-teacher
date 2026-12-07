// Registers saved while the phone had no connection. Classrooms often have
// weak signal, so a "Saqlash" that cannot reach the server is kept here and
// sent when the connection comes back (on the `online` event, on app start
// and from the Davomat screen).
//
// One entry per user + group + day: saving the same lesson again offline
// replaces the earlier entry instead of sending two. Entries carry the user
// id, so a shared phone never sends one teacher's register under another
// teacher's login.

const STORAGE_KEY = "ustoz.pendingAttendance";
export const QUEUE_EVENT = "ustoz:attendance-queue";

function read(storage) {
  try {
    const parsed = JSON.parse(storage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(storage, entries) {
  if (entries.length) storage.setItem(STORAGE_KEY, JSON.stringify(entries));
  else storage.removeItem(STORAGE_KEY);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(QUEUE_EVENT));
}

const sameLesson = (a, b) =>
  a.user_id === b.user_id && String(a.group_id) === String(b.group_id) && a.date === b.date;

/** True when the request never got an answer (offline, DNS, timeout). */
export function isNetworkError(error) {
  return Boolean(error) && !error.response;
}

export function enqueueAttendance(entry, storage = window.localStorage) {
  const entries = read(storage).filter((item) => !sameLesson(item, entry));
  entries.push({ ...entry, queued_at: new Date().toISOString() });
  write(storage, entries);
}

export function pendingAttendance(userId, storage = window.localStorage) {
  return read(storage).filter((item) => item.user_id === userId);
}

/** The queued register for one lesson, or null. */
export function pendingFor(userId, groupId, date, storage = window.localStorage) {
  return (
    read(storage).find((item) =>
      sameLesson(item, { user_id: userId, group_id: groupId, date }),
    ) || null
  );
}

/**
 * Sends this user's queued registers one by one with `send(payload)`.
 * - success: removed;
 * - no connection: kept, and the rest wait for the next attempt;
 * - refused by the server (e.g. the day is past the backfill window): removed
 *   and reported in `rejected`, since retrying can never succeed.
 */
export async function flushAttendance(userId, send, storage = window.localStorage) {
  const sent = [];
  const rejected = [];
  for (const entry of pendingAttendance(userId, storage)) {
    try {
      await send({ group_id: entry.group_id, date: entry.date, records: entry.records });
      sent.push(entry);
    } catch (error) {
      if (isNetworkError(error)) break;
      rejected.push({ entry, error });
    }
    // Re-read each time: the teacher may have queued something meanwhile.
    const done = [...sent, ...rejected.map((item) => item.entry)];
    write(
      storage,
      read(storage).filter(
        (item) => !done.some((d) => sameLesson(d, item) && d.queued_at === item.queued_at),
      ),
    );
  }
  return { sent, rejected };
}
