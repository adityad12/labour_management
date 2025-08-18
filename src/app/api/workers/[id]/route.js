// src/app/api/workers/[id]/route.js
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";

export async function GET(req, context) {
  await dbConnect();
  const { id } = await context.params;

  if (!id) {
    return NextResponse.json({ success: false, message: "Missing worker ID" }, { status: 400 });
  }

  try {
    const worker = await Worker.findById(id).lean();
    if (!worker) {
      return NextResponse.json({ success: false, message: "Worker not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, worker }, { status: 200 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, message: "Server error: " + error.message }, { status: 500 });
  }
}

export async function DELETE(req, context) {
  await dbConnect();
  const { id } = context.params;

  try {
    const result = await Worker.deleteOne({ _id: id });
    if (result.deletedCount === 0) {
      return NextResponse.json({ success: false, message: "Worker not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Worker deleted successfully" }, { status: 200 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, message: "Server error: " + error.message }, { status: 500 });
  }
}

export async function PATCH(req, context) {
  await dbConnect();
  const { id } = context.params;
  const body = await req.json();

  const updateFields = {};
  if (body.firstName !== undefined) updateFields.firstName = body.firstName;
  if (body.lastName !== undefined) updateFields.lastName = body.lastName;
  if (body.phone !== undefined) updateFields.phone = body.phone;
  if (body.wageType !== undefined) updateFields.wageType = body.wageType;
  if (body.wageAmount !== undefined) updateFields.wageAmount = body.wageAmount;

  if (Object.keys(updateFields).length === 0) {
    return NextResponse.json({ success: false, message: "No fields to update" }, { status: 400 });
  }

  try {
    const worker = await Worker.findByIdAndUpdate(id, updateFields, { new: true }).lean();
    if (!worker) {
      return NextResponse.json({ success: false, message: "Worker not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Worker updated", worker }, { status: 200 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, message: "Server error: " + error.message }, { status: 500 });
  }
}
