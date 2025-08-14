import clientPromise from "@/lib/db";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";

export async function DELETE(req, context) {
  const { id } = context.params; // ✅ No await

  try {
    const client = await clientPromise;
    const db = client.db();
    const workersCollection = db.collection("workers");

    const result = await workersCollection.deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return new Response(JSON.stringify({ error: "Worker not found" }), { status: 404 });
    }

    return new Response(JSON.stringify({ message: "Worker deleted successfully" }), { status: 200 });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}

export async function PATCH(req, context) {
  const { id } = context.params; // ✅ No await
  try {
    const db = (await clientPromise).db();
    const body = await req.json();

    const updateFields = {};
    if (body.firstName !== undefined) updateFields.firstName = body.firstName;
    if (body.lastName !== undefined) updateFields.lastName = body.lastName;
    if (body.phone !== undefined) updateFields.phone = body.phone;

    if (Object.keys(updateFields).length === 0) {
      return new Response(JSON.stringify({ error: "No fields to update" }), { status: 400 });
    }

    const result = await db.collection("workers").updateOne(
      { _id: new ObjectId(id) },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      return new Response(JSON.stringify({ error: "Worker not found" }), { status: 404 });
    }

    return new Response(JSON.stringify({ message: "Worker updated" }), { status: 200 });
  } catch (error) {
    console.error(error);
    return new Response(JSON.stringify({ error: "Server error" }), { status: 500 });
  }
}


export async function GET(req, context) {
  const { id } = await context.params;

  if (!id) {
    return NextResponse.json({ success: false, message: "Missing worker ID" }, { status: 400 });
  }

  try {
    const client = await clientPromise;
    const db = client.db();

    const worker = await db.collection("workers").findOne({ _id: new ObjectId(id) });

    if (!worker) {
      return NextResponse.json({ success: false, message: "Worker not found" }, { status: 404 });
    }

    // Return a success flag so both client and server components can check
    return NextResponse.json({ success: true, worker }, { status: 200 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, message: "Server error: " + error.message },
      { status: 500 }
    );
  }
}