// src/app/api/register/route.js
import { NextResponse } from "next/server";
import clientPromise from "@/lib/db"; // ✅ correct default import
import { hash } from "bcryptjs";

export async function POST(req) {
  try {
    const { firstName, lastName, organisation, phone, email, password } = await req.json();
    const client = await clientPromise;
    const db = client.db();

    const existingUser = await db.collection("users").findOne({ email });
    if (existingUser) {
      return NextResponse.json({ message: "User already exists" }, { status: 400 });
    }

    const hashed = await hash(password, 10);

    await db.collection("users").insertOne({
      firstName,
      lastName,
      organisation,
      phone,
      email,
      password: hashed,
    });

    return NextResponse.json({ message: "User registered successfully" }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Something went wrong" }, { status: 500 });
  }
}
