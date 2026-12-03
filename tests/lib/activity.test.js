import { describe, it, expect } from "vitest";
import { describeActivity, describeLedgerEntry } from "@/lib/activity";
import { formatINR, isoToDisplay } from "@/lib/format";
import { getWeeklyAttendance } from "@/lib/attendanceStats";

const worker = { firstName: "Ramesh", lastName: "Kumar" };

describe("describeActivity (dashboard feed)", () => {
  it("salary paid / earned", () => {
    expect(describeActivity({ type: "salary", transactionType: "debit", amount: 1500, worker })).toEqual({
      kind: "paid",
      text: "Paid ₹1,500 to Ramesh",
    });
    expect(describeActivity({ type: "salary", transactionType: "credit", amount: 500, note: "Attendance marked: present", worker }).kind).toBe("earned");
  });

  it("borrow, initial borrow and repay", () => {
    expect(describeActivity({ type: "borrow", transactionType: "borrow", amount: 200, note: "Initial borrowed amount", worker }).text).toBe(
      "Ramesh Kumar borrowed ₹200 (Initial)"
    );
    expect(describeActivity({ type: "borrow", transactionType: "repay", amount: 50, worker }).text).toBe("Ramesh Kumar repaid ₹50");
  });

  it("copes with a deleted worker and worker events", () => {
    expect(describeActivity({ type: "salary", transactionType: "debit", amount: 1, worker: null }).text).toBe("Paid ₹1 to Worker");
    expect(describeActivity({ type: "worker_added", note: "Added Ramesh Kumar" })).toEqual({ kind: "worker", text: "Added Ramesh Kumar" });
  });
});

describe("describeLedgerEntry", () => {
  it("maps normalized ledger types", () => {
    expect(describeLedgerEntry({ category: "borrow", type: "credit", amount: 10, note: "x", workerId: worker }).kind).toBe("repaid");
    expect(describeLedgerEntry({ category: "borrow", type: "debit", amount: 10, workerId: worker }).kind).toBe("borrowed");
    expect(describeLedgerEntry({ category: "salary", type: "debit", amount: 10, workerId: worker }).kind).toBe("paid");
  });
});

describe("format", () => {
  it("uses Indian digit grouping", () => {
    expect(formatINR(123456)).toBe("₹1,23,456");
    expect(formatINR(undefined)).toBe("₹0");
  });
  it("flips ISO dates for display", () => {
    expect(isoToDisplay("2026-12-03")).toBe("03-12-2026");
  });
});

describe("getWeeklyAttendance", () => {
  it("counts only Monday-Sunday of the current week", () => {
    const now = new Date(2026, 11, 3, 10); // Thu 3 Dec 2026, local time
    const att = [
      { date: new Date(2026, 10, 30, 12), status: "present" }, // Mon (this week)
      { date: new Date(2026, 11, 2, 12), status: "half" }, // Wed
      { date: new Date(2026, 11, 3, 12), status: "absent" }, // Thu
      { date: new Date(2026, 10, 29, 12), status: "present" }, // previous Sunday: excluded
    ];
    expect(getWeeklyAttendance(att, now)).toEqual({ present: 1, half: 1, absent: 1, total: 3 });
  });
});
