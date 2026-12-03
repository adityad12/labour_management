import { describe, it, expect, beforeAll } from "vitest";
import { connect, loginAs, req, makeOwner, makeWorker, json } from "../helpers";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";
import SalaryTransaction from "@/models/salaryTransaction";
import { istDateString, istNoon } from "@/lib/dates";

import * as markToday from "@/app/api/attendance/route";
import * as today from "@/app/api/attendance/today/route";
import * as past from "@/app/api/attendance/past/route";
import * as byDate from "@/app/api/attendance/by-date/route";
import * as unmarked from "@/app/api/workers/attendance/unmarked/route";
import * as todayList from "@/app/api/workers/attendance/route";

beforeAll(connect);

const mark = (workerId, status) =>
  markToday.POST(req("/api/attendance", { method: "POST", body: { workerId: String(workerId), status } }));

describe("POST /api/attendance (mark today)", () => {
  it("credits the day's wage once", async () => {
    const owner = await makeOwner();
    const w = await makeWorker(owner, { wageAmount: 500 });
    loginAs(owner._id);
    expect((await mark(w._id, "present")).status).toBe(200);
    expect((await Worker.findById(w._id)).dueSalary).toBe(500);
  });

  it("refuses a second mark on the same day (no double pay)", async () => {
    // Bug on main: the duplicate check compared a Date field to the string
    // "YYYY-MM-DD", which never matches, so a double-tap paid twice.
    const owner = await makeOwner();
    const w = await makeWorker(owner, { wageAmount: 500 });
    loginAs(owner._id);
    await mark(w._id, "present");
    const second = await mark(w._id, "present");
    expect(second.status).toBe(400);
    expect(await Attendance.countDocuments({ workerId: w._id })).toBe(1);
    expect((await Worker.findById(w._id)).dueSalary).toBe(500);
  });

  it("half day credits half the wage; absent credits nothing", async () => {
    const owner = await makeOwner();
    const a = await makeWorker(owner, { wageAmount: 500 });
    const b = await makeWorker(owner, { wageAmount: 500, firstName: "Sunil" });
    loginAs(owner._id);
    await mark(a._id, "half");
    await mark(b._id, "absent");
    expect((await Worker.findById(a._id)).dueSalary).toBe(250);
    expect((await Worker.findById(b._id)).dueSalary).toBe(0);
    expect(await SalaryTransaction.countDocuments({ workerId: b._id })).toBe(0);
  });

  it("cannot mark another owner's worker", async () => {
    const a = await makeOwner();
    const b = await makeOwner();
    const w = await makeWorker(a);
    loginAs(b._id);
    expect((await mark(w._id, "present")).status).toBe(404);
  });
});

describe("GET /api/attendance/today", () => {
  it("requires login and returns only the caller's records", async () => {
    // Bug on main: no auth; returned every owner's attendance for today.
    const a = await makeOwner();
    const b = await makeOwner();
    const mine = await makeWorker(a);
    const theirs = await makeWorker(b);
    await Attendance.create([
      { workerId: mine._id, status: "present", date: new Date() },
      { workerId: theirs._id, status: "present", date: new Date() },
    ]);
    expect((await today.GET(req("/api/attendance/today"))).status).toBe(401);
    loginAs(a._id);
    const { body } = await json(await today.GET(req("/api/attendance/today")));
    expect(body.attendance.map((r) => r.workerId)).toEqual([String(mine._id)]);
  });
});

describe("PUT /api/attendance/today (edit today's status)", () => {
  const edit = (workerId, newStatus, extra = {}) =>
    today.PUT(req("/api/attendance/today", { method: "PUT", body: { workerId: String(workerId), newStatus, ...extra } }));

  it("moves the salary credit from the old status to the new one", async () => {
    const owner = await makeOwner();
    const w = await makeWorker(owner, { wageAmount: 400 });
    loginAs(owner._id);
    await mark(w._id, "present");
    const res = await edit(w._id, "half");
    expect(res.status).toBe(200);
    expect((await Worker.findById(w._id)).dueSalary).toBe(200);
    const att = await Attendance.findOne({ workerId: w._id });
    expect(att.status).toBe("half");
    expect(att.history[0]).toMatchObject({ oldStatus: "present", newStatus: "half", changedBy: String(owner._id) });
  });

  it("requires login, ignores an ownerId sent in the body, and refuses other owners", async () => {
    // Bug on main: no auth at all; it trusted `ownerId` from the request body.
    const a = await makeOwner();
    const b = await makeOwner();
    const w = await makeWorker(a, { wageAmount: 400 });
    await Attendance.create({ workerId: w._id, status: "present", date: new Date() });

    expect((await edit(w._id, "absent", { ownerId: String(a._id) })).status).toBe(401);
    loginAs(b._id);
    expect((await edit(w._id, "absent", { ownerId: String(a._id) })).status).toBe(404);
    expect((await Attendance.findOne({ workerId: w._id })).status).toBe("present");
  });

  it("refuses to change a day that is locked by a salary payout", async () => {
    const owner = await makeOwner();
    const w = await makeWorker(owner, { wageAmount: 400 });
    loginAs(owner._id);
    await Attendance.create({ workerId: w._id, status: "present", date: new Date(), locked: true });
    expect((await edit(w._id, "absent")).status).toBe(409);
  });
});

describe("POST /api/attendance/past", () => {
  const markPast = (workerId, status, date) =>
    past.POST(req("/api/attendance/past", { method: "POST", body: { workerId: String(workerId), status, date } }));

  it("stores the record on the requested IST day and credits it", async () => {
    const owner = await makeOwner();
    const w = await makeWorker(owner, { wageAmount: 300 });
    loginAs(owner._id);
    const res = await markPast(w._id, "Present", "2026-11-30");
    expect(res.status).toBe(200);
    const att = await Attendance.findOne({ workerId: w._id });
    expect(istDateString(att.date)).toBe("2026-11-30");
    expect(att.status).toBe("present");
    expect((await Worker.findById(w._id)).dueSalary).toBe(300);
  });

  it("refuses duplicates and other owners' workers", async () => {
    const a = await makeOwner();
    const b = await makeOwner();
    const w = await makeWorker(a);
    loginAs(a._id);
    await markPast(w._id, "present", "2026-11-30");
    expect((await markPast(w._id, "present", "2026-11-30")).status).toBe(400);
    loginAs(b._id);
    expect((await markPast(w._id, "present", "2026-11-29")).status).toBe(404);
  });
});

describe("GET /api/attendance/by-date", () => {
  it("returns the owner's records for that IST day", async () => {
    const owner = await makeOwner();
    const w = await makeWorker(owner);
    await Attendance.create({ workerId: w._id, status: "half", date: istNoon("2026-11-28") });
    loginAs(owner._id);
    const { body } = await json(await byDate.GET(req("/api/attendance/by-date?date=2026-11-28")));
    expect(body.attendance).toHaveLength(1);
    expect(body.attendance[0]).toMatchObject({ status: "half", worker: { firstName: "Ramesh" } });
  });
});

describe("GET /api/workers/attendance/unmarked", () => {
  it("splits workers into marked and unmarked for a day", async () => {
    const owner = await makeOwner();
    const a = await makeWorker(owner);
    await makeWorker(owner, { firstName: "Sunil" });
    // Both workers must exist on that day.
    // (createdAt is immutable in Mongoose, so write to the raw collection.)
    await Worker.collection.updateMany({}, { $set: { createdAt: new Date("2026-11-01T00:00:00Z") } });
    await Attendance.create({ workerId: a._id, status: "present", date: istNoon("2026-11-28") });
    loginAs(owner._id);
    const { body } = await json(await unmarked.GET(req("/api/workers/attendance/unmarked?date=2026-11-28")));
    expect(body.markedWorkers.map((w) => w.firstName)).toEqual(["Ramesh"]);
    expect(body.unmarkedWorkers.map((w) => w.firstName)).toEqual(["Sunil"]);
  });

  it("excludes workers added after that day", async () => {
    const owner = await makeOwner();
    await makeWorker(owner); // created "now", i.e. after 2026-11-28
    loginAs(owner._id);
    const { body } = await json(await unmarked.GET(req("/api/workers/attendance/unmarked?date=2020-01-01")));
    expect(body.unmarkedWorkers).toHaveLength(0);
  });
});

describe("GET /api/workers/attendance (today's marked workers)", () => {
  it("lists only the caller's workers marked today", async () => {
    const a = await makeOwner();
    const b = await makeOwner();
    const mine = await makeWorker(a);
    const theirs = await makeWorker(b);
    await Attendance.create([
      { workerId: mine._id, status: "present", date: new Date() },
      { workerId: theirs._id, status: "present", date: new Date() },
    ]);
    loginAs(a._id);
    const { body } = await json(await todayList.GET(req("/api/workers/attendance")));
    expect(body.workers.map((w) => w._id)).toEqual([String(mine._id)]);
  });
});
