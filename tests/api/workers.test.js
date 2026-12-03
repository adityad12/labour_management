import { describe, it, expect, beforeAll } from "vitest";
import { connect, loginAs, req, params, makeOwner, makeWorker, json } from "../helpers";
import Worker from "@/models/worker";
import BorrowTransaction from "@/models/borrowTransaction";

import * as workerById from "@/app/api/workers/[id]/route";
import * as borrowed from "@/app/api/workers/[id]/borrowed/route";
import * as borrow from "@/app/api/workers/borrow/[id]/route";
import * as repay from "@/app/api/workers/repay/[id]/route";
import * as borrowTx from "@/app/api/workers/borrow-transactions/[id]/route";
import * as attendanceById from "@/app/api/workers/attendance/[id]/route";
import * as dueSalaryById from "@/app/api/workers/due-salary/[id]/route";
import * as dueSalaryAll from "@/app/api/workers/due-salary/route";
import * as archiveDelete from "@/app/api/workers/archive-delete/[id]/route";

beforeAll(connect);

describe("GET /api/workers/[id]", () => {
  it("rejects anonymous callers", async () => {
    const owner = await makeOwner();
    const w = await makeWorker(owner);
    const { status } = await json(await workerById.GET(req(`/api/workers/${w._id}`), params({ id: String(w._id) })));
    expect(status).toBe(401);
  });

  it("hides another owner's worker", async () => {
    const a = await makeOwner();
    const b = await makeOwner();
    const w = await makeWorker(a);
    loginAs(b._id);
    const { status } = await json(await workerById.GET(req(`/api/workers/${w._id}`), params({ id: String(w._id) })));
    expect(status).toBe(404);
  });

  it("returns the caller's own worker", async () => {
    const owner = await makeOwner();
    const w = await makeWorker(owner);
    loginAs(owner._id);
    const { status, body } = await json(await workerById.GET(req(`/api/workers/${w._id}`), params({ id: String(w._id) })));
    expect(status).toBe(200);
    expect(body.worker.firstName).toBe("Ramesh");
  });
});

describe("PATCH /api/workers/[id] (edit worker)", () => {
  it("updates the owner's worker", async () => {
    // Bug on main: `context.params` was not awaited, so id was undefined
    // and every edit failed with "Worker not found".
    const owner = await makeOwner();
    const w = await makeWorker(owner);
    loginAs(owner._id);
    const { status, body } = await json(
      await workerById.PATCH(
        req(`/api/workers/${w._id}`, { method: "PATCH", body: { firstName: "Suresh", wageAmount: 650, phone: null } }),
        params({ id: String(w._id) })
      )
    );
    expect(status).toBe(200);
    expect(body.worker.firstName).toBe("Suresh");
    expect(body.worker.wageAmount).toBe(650);
  });

  it("cannot edit another owner's worker", async () => {
    const a = await makeOwner();
    const b = await makeOwner();
    const w = await makeWorker(a);
    loginAs(b._id);
    const res = await workerById.PATCH(
      req(`/api/workers/${w._id}`, { method: "PATCH", body: { firstName: "Hacked" } }),
      params({ id: String(w._id) })
    );
    expect(res.status).toBe(404);
    expect((await Worker.findById(w._id)).firstName).toBe("Ramesh");
  });
});

describe("DELETE /api/workers/[id]", () => {
  it("cannot delete another owner's worker", async () => {
    const a = await makeOwner();
    const b = await makeOwner();
    const w = await makeWorker(a);
    loginAs(b._id);
    const res = await workerById.DELETE(req(`/api/workers/${w._id}`, { method: "DELETE" }), params({ id: String(w._id) }));
    expect(res.status).toBe(404);
    expect(await Worker.findById(w._id)).not.toBeNull();
  });
});

describe("borrow / repay", () => {
  it("borrow adds to the balance and logs old/new amounts", async () => {
    const owner = await makeOwner();
    const w = await makeWorker(owner, { borrowedAmount: 100 });
    loginAs(owner._id);
    const { body } = await json(
      await borrow.POST(req(`/x`, { method: "POST", body: { amount: 250, reason: "Seeds" } }), params({ id: String(w._id) }))
    );
    expect(body.updatedBorrowedAmount).toBe(350);
    const tx = await BorrowTransaction.findOne({ workerId: w._id });
    expect(tx).toMatchObject({ oldAmount: 100, newAmount: 350, note: "Seeds" });
  });

  it("cannot borrow against another owner's worker", async () => {
    const a = await makeOwner();
    const b = await makeOwner();
    const w = await makeWorker(a);
    loginAs(b._id);
    const res = await borrow.POST(req(`/x`, { method: "POST", body: { amount: 50 } }), params({ id: String(w._id) }));
    expect(res.status).toBe(404);
    expect((await Worker.findById(w._id)).borrowedAmount).toBe(0);
  });

  it("rejects a repayment larger than what is owed", async () => {
    // Bug on main: balance was clamped to 0 but the log recorded
    // oldAmount = 0 + amount, inventing money that was never borrowed.
    const owner = await makeOwner();
    const w = await makeWorker(owner, { borrowedAmount: 100 });
    loginAs(owner._id);
    const res = await repay.POST(req(`/x`, { method: "POST", body: { amount: 300 } }), params({ id: String(w._id) }));
    expect(res.status).toBe(400);
    expect((await Worker.findById(w._id)).borrowedAmount).toBe(100);
    expect(await BorrowTransaction.countDocuments()).toBe(0);
  });

  it("repays part of a loan", async () => {
    const owner = await makeOwner();
    const w = await makeWorker(owner, { borrowedAmount: 100 });
    loginAs(owner._id);
    const { body } = await json(
      await repay.POST(req(`/x`, { method: "POST", body: { amount: 40 } }), params({ id: String(w._id) }))
    );
    expect(body.updatedBorrowedAmount).toBe(60);
    expect(await BorrowTransaction.findOne()).toMatchObject({ type: "repay", oldAmount: 100, newAmount: 60 });
  });
});

describe("read-only worker endpoints are owner-scoped", () => {
  const cases = [
    ["borrowed", (id) => borrowed.GET(req(`/api/workers/${id}/borrowed`), params({ id }))],
    ["borrow-transactions", (id) => borrowTx.GET(req(`/api/workers/borrow-transactions/${id}`), params({ id }))],
    ["attendance/[id]", (id) => attendanceById.GET(req(`/api/workers/attendance/${id}`), params({ id }))],
    ["due-salary/[id]", (id) => dueSalaryById.GET(req(`/api/workers/due-salary/${id}`), params({ id }))],
  ];

  for (const [name, call] of cases) {
    it(`${name}: 401 when logged out, 404 for another owner's worker`, async () => {
      const a = await makeOwner();
      const b = await makeOwner();
      const w = await makeWorker(a);
      expect((await call(String(w._id))).status).toBe(401);
      loginAs(b._id);
      expect((await call(String(w._id))).status).toBe(404);
      loginAs(a._id);
      expect((await call(String(w._id))).status).toBe(200);
    });
  }
});

describe("GET /api/workers/due-salary (all workers)", () => {
  it("requires login and only returns the caller's workers", async () => {
    // Bug on main: no auth at all, and it returned every owner's workers.
    const a = await makeOwner();
    const b = await makeOwner();
    const mine = await makeWorker(a);
    const theirs = await makeWorker(b);
    expect((await dueSalaryAll.GET(req("/api/workers/due-salary"))).status).toBe(401);
    loginAs(a._id);
    const { body } = await json(await dueSalaryAll.GET(req("/api/workers/due-salary")));
    expect(Object.keys(body.salaries)).toEqual([String(mine._id)]);
    expect(body.salaries[String(theirs._id)]).toBeUndefined();
  });
});

describe("POST /api/workers/archive-delete/[id]", () => {
  it("archives the owner's worker", async () => {
    const owner = await makeOwner();
    const w = await makeWorker(owner);
    loginAs(owner._id);
    const res = await archiveDelete.POST(req("/x", { method: "POST" }), params({ id: String(w._id) }));
    expect(res.status).toBe(200);
    expect(await Worker.findById(w._id)).toBeNull();
  });
});
