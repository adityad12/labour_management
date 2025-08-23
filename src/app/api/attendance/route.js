// /app/api/attendance/route.js
import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import Attendance from "@/models/attendance";
import Worker from "@/models/worker";
import SalaryTransaction from "@/models/salaryTransaction";

const secret = process.env.NEXTAUTH_SECRET;

export async function POST(req) {
  try {
    await dbConnect();

    // ✅ Authenticate owner
    const token = await getToken({
      req,
      secret,
      secureCookie: process.env.NODE_ENV === "production",
    });

    if (!token?.sub) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { workerId, status, remarks } = await req.json();

    if (!workerId || !status) {
      return NextResponse.json({ success: false, message: "Missing fields" }, { status: 400 });
    }
    const worker = await Worker.findById(workerId);
    if (!worker) {
      return NextResponse.json({ success: false, error: "Worker not found" }, { status: 404 });
    }

    const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
    const existing = await Attendance.findOne({ workerId, date: today });
    if (existing) {
      return NextResponse.json({ success: false, error: "Attendance already marked" }, { status: 400 });
    }
    
    // Create attendance document using Mongoose
    const newAttendance = await Attendance.create({
      workerId,
      status: status.toLowerCase(), // "present", "absent", "half"
      remarks: remarks || "",
      date: new Date(),
    });

// ✅ Update salary (credit)
    let creditAmount = 0;
    if (status.toLowerCase() === "present") {
      creditAmount = worker.wageAmount;
    } else if (status.toLowerCase() === "half") {
      creditAmount = worker.wageAmount / 2;
    }

    if (creditAmount > 0) {
      // record salary transaction with ownerId
      await SalaryTransaction.create({
        ownerId: token.id,
        workerId, 
        type: "credit",
        amount: creditAmount,
        note: `Attendance marked: ${status}`,
        oldBalance: Number(worker.dueSalary),
        newBalance: Number(worker.dueSalary) + Number(creditAmount)
      });

       worker.dueSalary += creditAmount;
       await worker.save();
    }

    return NextResponse.json({ success: true, attendance: newAttendance });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: "Server error: " + err.message }, { status: 500 });
  }
}


