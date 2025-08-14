// src/app/api/owner/login/route.js
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import clientPromise from '@/lib/db'; // using clientPromise instead of connectDB

export async function POST(req) {
  const { email, password } = await req.json();
  
  try {
    const client = await clientPromise;
    const db = client.db(); // change to your DB name
    const owner = await db.collection("users").findOne({ email });

    if (!owner) {
      return NextResponse.json({ success: false, error: 'Owner not found' }, { status: 404 });
    }

    const isMatch = await bcrypt.compare(password, owner.password);
    if (!isMatch) {
      return NextResponse.json({ success: false, error: 'Incorrect password' }, { status: 401 });
    }

    return NextResponse.json({ success: true, ownerId: owner._id, name: owner.name });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
