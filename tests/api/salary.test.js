import { describe, it, expect, beforeAll } from "vitest";
import { connect, loginAs, req, params, makeOwner, makeWorker, json } from "../helpers";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";
import SalaryTransaction from "@/models/salaryTransaction";
import BorrowTransaction from "@/models/borrowTransaction";

import * as pay from "@/app/api/salary/pay/route";
import * as salaryRepay from "@/app/api/salary/repay/[id]/route";
import * as salaryDue from "@/app/api/salary/due/[Id]/route";
import * as recent from "@/app/api/salary/recent/route";
import * as total from "@/app/api/workers/due-salary/total/route";
import * as ledger from "@/app/api/ledger/route";

beforeAll(connect);

describe("POST /api/salary/pay", () => {
  const payReq = (workerId, amount) =>
    pay.POST(req("/api/salary/pay", { method: "POST", body: { workerId: String(workerId), amount } }));

  it("pays, reduces due salary and locks today's attendance", async () => {
    const owner = await makeOwner();
    const w = await makeWorker(owner, { dueSalary: 1000 });
    await Attendance.create({ workerId: w._id, status: "present", date: new Date() });
    loginAs(owner._id);
    const res = await payReq(w._id, 600);
    expect(res.status).toBe(200);
    expect((await Worker.findById(w._id)).dueSalary).toBe(400);
    expect(await SalaryTransaction.findOne()).toMatchObject({ type: "debit", amount: 600, oldBalance: 1000, newBalance: 400 });
    expect((await Attendance.findOne({ workerId: w._id })).locked).toBe(true);
  });

  it("refuses to pay more than is due", async () => {
    const owner = await makeOwner();
    const w = await makeWorker(owner, { dueSalary: 100 });
    loginAs(owner._id);
    expect((await payReq(w._id, 101)).status).toBe(400);
  });

  it("cannot pay another owner's worker", async () => {
    const a = await makeOwner();
    const b = await makeOwner();
    const w = await makeWorker(a, { dueSalary: 100 });
    loginAs(b._id);
    expect((await payReq(w._id, 50)).status).toBe(404);
  });
});

describe("POST /api/salary/repay/[id] (repay a loan from salary)", () => {
  const repayReq = (workerId, amount) =>
    salaryRepay.POST(req("/x", { method: "POST", body: { amount } }), params({ id: String(workerId) }));

  it("moves money from due salary to the loan, with correct logs", async () => {
    const owner = await makeOwner();
    const w = await makeWorker(owner, { dueSalary: 1000, borrowedAmount: 300 });
    loginAs(owner._id);
    const { status, body } = await json(await repayReq(w._id, 200));
    expect(status).toBe(200);
    expect(body.updatedBorrowedAmount).toBe(100);
    expect(body.salaryBalance).toBe(800); // was `worker.salaryBalance`, a field that doesn't exist
    expect(await SalaryTransaction.findOne()).toMatchObject({ oldBalance: 1000, newBalance: 800 });
    expect(await BorrowTransaction.findOne()).toMatchObject({ oldAmount: 300, newAmount: 100 });
  });

  it("refuses more than the due salary or more than the loan", async () => {
    // Bug on main: both balances were clamped to 0, so repaying ₹500 from
    // ₹100 of salary wiped ₹500 of debt and logged a fake ₹500 debit.
    const owner = await makeOwner();
    const w = await makeWorker(owner, { dueSalary: 100, borrowedAmount: 500 });
    loginAs(owner._id);
    expect((await repayReq(w._id, 500)).status).toBe(400);
    const w2 = await makeWorker(owner, { dueSalary: 500, borrowedAmount: 100, firstName: "Sunil" });
    expect((await repayReq(w2._id, 500)).status).toBe(400);
    expect(await SalaryTransaction.countDocuments()).toBe(0);
  });

  it("cannot touch another owner's worker", async () => {
    const a = await makeOwner();
    const b = await makeOwner();
    const w = await makeWorker(a, { dueSalary: 1000, borrowedAmount: 300 });
    loginAs(b._id);
    expect((await repayReq(w._id, 100)).status).toBe(404);
  });
});

describe("owner-scoped salary reads", () => {
  it("salary/due/[Id] needs login and ownership", async () => {
    const a = await makeOwner();
    const b = await makeOwner();
    const w = await makeWorker(a);
    const call = () => salaryDue.GET(req(`/api/salary/due/${w._id}`), params({ Id: String(w._id) }));
    expect((await call()).status).toBe(401);
    loginAs(b._id);
    expect((await call()).status).toBe(404);
    loginAs(a._id);
    expect((await call()).status).toBe(200);
  });

  it("recent / total / ledger only show the caller's data", async () => {
    const a = await makeOwner();
    const b = await makeOwner();
    const mine = await makeWorker(a, { dueSalary: 700 });
    const theirs = await makeWorker(b, { dueSalary: 999 });
    for (const [owner, w] of [[a, mine], [b, theirs]]) {
      await SalaryTransaction.create({ ownerId: String(owner._id), workerId: w._id, type: "credit", amount: 10, oldBalance: 0, newBalance: 10 });
    }
    loginAs(a._id);
    expect((await json(await recent.GET(req("/api/salary/recent")))).body.recent).toHaveLength(1);
    expect((await json(await total.GET(req("/api/workers/due-salary/total")))).body.totalDue).toBe(700);
    expect((await json(await ledger.GET(req("/api/ledger?limit=all")))).body.transactions).toHaveLength(1);
  });
});
