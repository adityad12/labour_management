import { NextResponse } from "next/server";
import webpush from "web-push";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";

export async function GET(req) {
  try {
    await dbConnect();

    // 1️⃣ Get the user ID from query params
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    // 2️⃣ Fetch user's stored subscription object
    const user = await User.findById(userId);

    if (!user || !user.webPushSubscription) {
      return NextResponse.json(
        { error: "User has no subscription" },
        { status: 404 }
      );
    }

    const subscription = user.webPushSubscription;

    // 3️⃣ Set VAPID keys (use your Firebase VAPID keys)
    webpush.setVapidDetails(
      "mailto:admin@yourapp.com",
      process.env.VAPID_PUBLIC_KEY,   // PUBLIC KEY
      process.env.VAPID_PRIVATE_KEY       // PRIVATE KEY
    );

    // 4️⃣ Build the payload
    const payload = JSON.stringify({
      title: "iOS Test Notification",
      body: "Hello from your WebPush API!",
      icon: "/icons/icon-192.png"
    });

    // 5️⃣ Send push notification
    await webpush.sendNotification(subscription, payload);

    return NextResponse.json({ success: true, message: "Notification sent" });

  } catch (err) {
    console.error("Push error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
