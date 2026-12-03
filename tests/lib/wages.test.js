import { describe, it, expect } from "vitest";
import { creditFor, netBalance, maxRepayFromSalary, isValidStatus } from "@/lib/wages";
import { isStrongPassword, normalizeEmail, cleanPhone, INDIAN_PHONE_REGEX } from "@/lib/validation";

describe("creditFor", () => {
  it("pays full, half or nothing, case-insensitively", () => {
    expect(creditFor("present", 500)).toBe(500);
    expect(creditFor("Half", 500)).toBe(250);
    expect(creditFor("absent", 500)).toBe(0);
    expect(creditFor("bogus", 500)).toBe(0);
  });
});

describe("netBalance", () => {
  it("is positive when the worker owes the owner", () => {
    expect(netBalance({ borrowedAmount: 900, dueSalary: 300 })).toEqual({ diff: 600, abs: 600, workerOwes: true });
  });
  it("is negative when the owner owes the worker", () => {
    expect(netBalance({ borrowedAmount: 100, dueSalary: 300 })).toEqual({ diff: -200, abs: 200, workerOwes: false });
  });
  it("treats missing values as zero", () => {
    expect(netBalance({})).toEqual({ diff: 0, abs: 0, workerOwes: false });
  });
});

describe("maxRepayFromSalary", () => {
  it("is the smaller of due salary and loan", () => {
    expect(maxRepayFromSalary({ borrowedAmount: 500, dueSalary: 100 })).toBe(100);
    expect(maxRepayFromSalary({ borrowedAmount: 100, dueSalary: 500 })).toBe(100);
    expect(maxRepayFromSalary({ borrowedAmount: 0, dueSalary: 500 })).toBe(0);
  });
});

describe("validation", () => {
  it("statuses", () => {
    expect(isValidStatus("Present")).toBe(true);
    expect(isValidStatus("late")).toBe(false);
  });
  it("password rule: 12+ chars with upper, lower and digit", () => {
    expect(isStrongPassword("CorrectHorse1")).toBe(true);
    expect(isStrongPassword("correcthorse1")).toBe(false);
    expect(isStrongPassword("Short1A")).toBe(false);
  });
  it("normalizes emails and phones", () => {
    expect(normalizeEmail("  Ravi@Example.COM ")).toBe("ravi@example.com");
    expect(cleanPhone("98765 43210")).toBe("9876543210");
    expect(INDIAN_PHONE_REGEX.test("9876543210")).toBe(true);
    expect(INDIAN_PHONE_REGEX.test("1234567890")).toBe(false);
  });
});
