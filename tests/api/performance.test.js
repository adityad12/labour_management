// Steps 2-4 of the speed-up: indexes, index-friendly day queries, smaller responses.
import { describe, it, expect, beforeAll } from "vitest";
import { connect, loginAs, req, makeOwner, makeWorker, json } from "../helpers";
import Attendance from "@/models/attendance";
import SalaryTransaction from "@/models/salaryTransaction";
import BorrowTransaction from "@/models/borrowTransaction";
import Worker from "@/models/worker";
import RecentActivity from "@/models/recentActivity";
import { istDateString, istDayFilter, istNoon } from "@/lib/dates";

import * as dashboard from "@/app/api/dashboard/route";
import * as allWorkers from "@/app/api/workers/attendance/all-workers/route";
import * as recent from "@/app/api/recent-activities/route";

beforeAll(connect);

/** Names of the index stages MongoDB's query planner picked. */
function stagesOf(plan) {
  const out = [];
  const walk = (p) => {
    if (!p) return;
    out.push(p.stage);
    walk(p.inputStage);
    (p.inputStages || []).forEach(walk);
  };
  walk(plan);
  return out;
}

describe("indexes (step 2) + range day queries (step 3)", () => {
  it("the models declare the new indexes", () => {
    const keys = (Model) => Model.schema.indexes().map(([k]) => JSON.stringify(k));
    expect(keys(Attendance)).toContain(JSON.stringify({ workerId: 1, date: 1 }));
    expect(keys(SalaryTransaction)).toContain(JSON.stringify({ ownerId: 1, date: -1 }));
    expect(keys(BorrowTransaction)).toContain(JSON.stringify({ workerId: 1, date: -1 }));
    expect(keys(Worker)).toContain(JSON.stringify({ OwnerId: 1, createdAt: 1 }));
    expect(keys(RecentActivity)).toContain(JSON.stringify({ ownerId: 1, date: -1 }));
  });

  it("a 'this worker, this day' query is answered with an index scan, not a full scan", async () => {
    await Attendance.syncIndexes(); // make sure the index exists in the test DB
    const owner = await makeOwner();
    const w = await makeWorker(owner);
    await Attendance.create([
      { workerId: w._id, status: "present", date: istNoon("2026-11-28") },
      { workerId: w._id, status: "half", date: istNoon("2026-11-29") },
    ]);

    const explain = await Attendance.find({ workerId: w._id, date: istDayFilter("2026-11-29") }).explain("queryPlanner");
    const stages = stagesOf(explain.queryPlanner.winningPlan);
    expect(stages).toContain("IXSCAN");
    expect(stages).not.toContain("COLLSCAN");
  });

  it("the range filter matches exactly the IST day (same result as the old $dateToString)", async () => {
    const owner = await makeOwner();
    const w = await makeWorker(owner);
    await Attendance.create([
      { workerId: w._id, status: "present", date: new Date("2026-11-28T18:29:59.999Z") }, // 23:59:59 IST, 28th
      { workerId: w._id, status: "half", date: new Date("2026-11-28T18:30:00.000Z") }, // 00:00 IST, 29th
    ]);
    const found = await Attendance.find({ workerId: w._id, date: istDayFilter("2026-11-29") }).lean();
    expect(found.map((a) => a.status)).toEqual(["half"]);
  });
});

describe("GET /api/dashboard (step 4: one request instead of three)", () => {
  it("returns workers with today's status, totals and recent activity, for the caller only", async () => {
    const owner = await makeOwner();
    const other = await makeOwner();
    const a = await makeWorker(owner, { firstName: "Asha", dueSalary: 300, borrowedAmount: 100 });
    await makeWorker(owner, { firstName: "Bala", dueSalary: 200 });
    await makeWorker(other, { firstName: "NotMine", dueSalary: 999 });
    await Attendance.create([
      { workerId: a._id, status: "half", date: new Date() },
      { workerId: a._id, status: "present", date: istNoon("2026-01-01") }, // old: must not count as today
    ]);
    await RecentActivity.create({ ownerId: String(owner._id), workerId: a._id, type: "worker_added", note: "Added Asha" });

    expect((await dashboard.GET(req("/api/dashboard"))).status).toBe(401);

    loginAs(owner._id);
    const { status, body } = await json(await dashboard.GET(req("/api/dashboard")));
    expect(status).toBe(200);
    expect(body.workers.map((w) => w.firstName)).toEqual(["Asha", "Bala"]);
    expect(body.workers.find((w) => w.firstName === "Asha").todayStatus).toBe("half");
    expect(body.workers.find((w) => w.firstName === "Bala").todayStatus).toBeNull();
    expect(body.totalDue).toBe(500);
    expect(body.totalBorrowed).toBe(100);
    expect(body.recentActivities).toEqual([expect.objectContaining({ type: "worker_added", note: "Added Asha" })]);
    expect(body.workers[0].attendance).toBeUndefined(); // no attendance history in the payload
  });
});

describe("GET /api/workers/attendance/all-workers?from=", () => {
  it("returns only records from that day on, and everything without `from`", async () => {
    const owner = await makeOwner();
    const w = await makeWorker(owner);
    await Attendance.create([
      { workerId: w._id, status: "present", date: istNoon("2026-11-01") },
      { workerId: w._id, status: "half", date: istNoon("2026-11-30") },
    ]);
    loginAs(owner._id);

    const recentOnly = await json(await allWorkers.GET(req("/api/workers/attendance/all-workers?from=2026-11-30")));
    expect(recentOnly.body.workers[0].attendance.map((a) => a.status)).toEqual(["half"]);

    const everything = await json(await allWorkers.GET(req("/api/workers/attendance/all-workers")));
    expect(everything.body.workers[0].attendance).toHaveLength(2);

    expect((await allWorkers.GET(req("/api/workers/attendance/all-workers?from=yesterday"))).status).toBe(400);
  });
});

describe("GET /api/recent-activities (now parallel + lean)", () => {
  it("keeps the same response shape, newest first, with worker names", async () => {
    const owner = await makeOwner();
    const w = await makeWorker(owner);
    await SalaryTransaction.create({ ownerId: String(owner._id), workerId: w._id, type: "debit", amount: 50, oldBalance: 50, newBalance: 0, date: new Date("2026-11-01") });
    await BorrowTransaction.create({ ownerId: String(owner._id), workerId: w._id, type: "borrow", amount: 20, oldAmount: 0, newAmount: 20, date: new Date("2026-11-02") });
    loginAs(owner._id);
    const { body } = await json(await recent.GET(req("/api/recent-activities?limit=5")));
    expect(body.map((a) => a.type)).toEqual(["borrow", "salary"]);
    expect(body[0]).toMatchObject({ transactionType: "borrow", amount: 20, worker: { firstName: "Ramesh", lastName: "Kumar" } });
    expect(istDateString(body[1].date)).toBe("2026-11-01");
  });
});
