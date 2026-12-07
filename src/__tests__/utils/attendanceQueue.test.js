import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  enqueueAttendance,
  flushAttendance,
  isNetworkError,
  pendingAttendance,
  pendingFor,
} from "../../utils/attendanceQueue";

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
}

const records = [{ student_id: "s1", status: "present" }];
const offline = () => Object.assign(new Error("Network Error"), { response: undefined });
const refused = () => Object.assign(new Error("400"), { response: { status: 400 } });

describe("attendance queue", () => {
  let storage;
  beforeEach(() => {
    storage = memoryStorage();
  });

  it("keeps one entry per user, group and day", () => {
    enqueueAttendance({ user_id: "u1", group_id: "g1", date: "2026-12-07", records }, storage);
    enqueueAttendance(
      { user_id: "u1", group_id: "g1", date: "2026-12-07", records: [{ student_id: "s1", status: "absent" }] },
      storage,
    );
    enqueueAttendance({ user_id: "u2", group_id: "g1", date: "2026-12-07", records }, storage);

    expect(pendingAttendance("u1", storage)).toHaveLength(1);
    expect(pendingFor("u1", "g1", "2026-12-07", storage).records[0].status).toBe("absent");
    expect(pendingAttendance("u2", storage)).toHaveLength(1);
  });

  it("sends, keeps on no connection, drops what the server refuses", async () => {
    enqueueAttendance({ user_id: "u1", group_id: "g1", date: "2026-12-05", records }, storage);
    enqueueAttendance({ user_id: "u1", group_id: "g2", date: "2026-12-06", records }, storage);
    enqueueAttendance({ user_id: "u1", group_id: "g3", date: "2026-12-07", records }, storage);
    enqueueAttendance({ user_id: "u2", group_id: "g9", date: "2026-12-07", records }, storage);

    const send = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(refused())
      .mockRejectedValueOnce(offline());
    const result = await flushAttendance("u1", send, storage);

    expect(result.sent).toHaveLength(1);
    expect(result.rejected).toHaveLength(1);
    expect(send).toHaveBeenCalledTimes(3);
    expect(send.mock.calls[0][0]).toEqual({ group_id: "g1", date: "2026-12-05", records });
    // g3 waits for the connection; u2's register was never touched.
    expect(pendingAttendance("u1", storage).map((e) => e.group_id)).toEqual(["g3"]);
    expect(pendingAttendance("u2", storage)).toHaveLength(1);
  });

  it("tells a network failure from a server answer", () => {
    expect(isNetworkError(offline())).toBe(true);
    expect(isNetworkError(refused())).toBe(false);
    expect(isNetworkError(null)).toBe(false);
  });
});
