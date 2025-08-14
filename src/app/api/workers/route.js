import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/db";

const secret = process.env.NEXTAUTH_SECRET;

export async function GET(req) {
  try {
    const token = await getToken({ req, secret, secureCookie: process.env.NODE_ENV === "production" });

    if (!token?.sub) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const client = await clientPromise;
    const db = client.db();

    const workers = await db
      .collection("workers")
      .find({ ownerId: token.sub })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({ success: true, workers });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: "Server error" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const token = await getToken({ req, secret, secureCookie: process.env.NODE_ENV === "production" });

    if (!token?.sub) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { firstName, lastName, phone, wageType, wageAmount } = await req.json();

    if (!firstName || !lastName || !phone || !wageType || !wageAmount) {
      return NextResponse.json({ success: false, error: "All fields are required" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db();

    const existingWorker = await db.collection("workers").findOne({ phone });
    if (existingWorker) {
      return NextResponse.json({ success: false, error: "Phone number already exists" }, { status: 400 });
    }

    const result = await db.collection("workers").insertOne({
      ownerId: token.sub,
      firstName,
      lastName,
      phone,
      wageType,
      wageAmount: Number(wageAmount),
      createdAt: new Date(),
    });

    return NextResponse.json({ success: true, workerId: result.insertedId });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: "Server error" }, { status: 500 });
  }
}
