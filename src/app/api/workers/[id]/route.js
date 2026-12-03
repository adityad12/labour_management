// src/app/api/workers/[id]/route.js
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { getOwnerId, unauthorized, workerNotFound, findOwnedWorker } from "@/lib/session";

export async function GET(req, context) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();
  await dbConnect();

  const { id } = await context.params;
  const worker = await findOwnedWorker(ownerId, id);
  if (!worker) return workerNotFound();

  return NextResponse.json({ success: true, worker: worker.toObject() }, { status: 200 });
}

export async function DELETE(req, context) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();
  await dbConnect();

  const { id } = await context.params; // params is a Promise in Next 15+
  const worker = await findOwnedWorker(ownerId, id);
  if (!worker) return workerNotFound();

  await worker.deleteOne();
  return NextResponse.json({ success: true, message: "Worker deleted successfully" }, { status: 200 });
}

export async function PATCH(req, context) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();
  await dbConnect();

  // Bug fix: this used `context.params` without `await`, so `id` was always
  // undefined and every edit failed with "Worker not found".
  const { id } = await context.params;
  const body = await req.json();

  const updateFields = {};
  if (body.firstName !== undefined) updateFields.firstName = body.firstName;
  if (body.lastName !== undefined) updateFields.lastName = body.lastName;
  if (body.phone !== undefined) updateFields.phone = body.phone;
  if (body.wageType !== undefined) updateFields.wageType = body.wageType;
  if (body.wageAmount !== undefined) updateFields.wageAmount = body.wageAmount;

  if (Object.keys(updateFields).length === 0) {
    return NextResponse.json({ success: false, error: "No fields to update" }, { status: 400 });
  }

  try {
    const worker = await findOwnedWorker(ownerId, id);
    if (!worker) return workerNotFound();

    worker.set(updateFields);
    await worker.save(); // save() runs the schema validators (phone format, wage >= 0)

    return NextResponse.json({ success: true, message: "Worker updated", worker: worker.toObject() }, { status: 200 });
  } catch (error) {
    console.error(error);
    const status = error.name === "ValidationError" ? 400 : 500;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}
